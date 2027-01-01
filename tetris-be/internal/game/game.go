package game

import (
	"errors"
	"fmt"
	"log"
	"sync"
	"sync/atomic"
	"time"
)

const (
	// The server plays on without a client whose inputs are this many frames late.
	maxInputDelay = 4
	// A client may run this far ahead of the server clock.
	maxInputLead = TICK
	// How often each player gets a snapshot, even when nothing went wrong.
	snapshotEvery = TICK
)

// What the other player is told about someone.
const (
	statusHere         = "here"
	statusAway         = "away" // the tab is hidden
	statusDisconnected = "disconnected"
)

// Game runs one match. A single goroutine ticks both players, and mu guards all of
// its state. The room goroutine must never wait for mu, because a tick can be
// waiting for the room to take a packet.
type Game struct {
	mu          sync.Mutex
	players     []*FrameExecutor // in no particular order, always two during a match
	tickFrame   int
	paused      bool
	winner      string
	playing     atomic.Bool
	send        func(Packet)
	isConnected func(playerId string) bool
	done        <-chan struct{} // closed when the room closes
}

type FrameExecutor struct {
	playerId string
	frames   *FrameQueue
	opponent *FrameExecutor
	/*
		If the gap between netFrame and the game's tickFrame becomes large because the client hasn't sent periodic
		updates—  the server will auto simulate the frames state for that duration.
	*/
	netFrame  int //last frame received from client
	listBlock []int

	isAway        bool   // the client said its tab is hidden
	status        string // isAway plus whether the socket is there
	needsSnapshot bool
	missedEnd     bool // was not connected when the match ended

	// The client's clock when it last sent something, and when that arrived.
	clientTime   int64
	clientSeenAt time.Time
}

func NewFrameExecutor(playerId string) *FrameExecutor {
	return &FrameExecutor{
		playerId:  playerId,
		frames:    NewQueue(QUEUE_SIZE),
		netFrame:  1,
		listBlock: make([]int, 0),
		status:    statusHere,
	}
}

var ErrGameOver = errors.New("game over")
var ErrOutOfRange = errors.New("out of range")

func NewGame(send func(Packet), isConnected func(string) bool, done <-chan struct{}) *Game {
	return &Game{send: send, isConnected: isConnected, done: done}
}

func (g *Game) IsPlaying() bool {
	return g.playing.Load()
}

// PlayerIDs lists who is in the running match, connected or not.
func (g *Game) PlayerIDs() []string {
	if !g.IsPlaying() {
		return nil
	}
	g.mu.Lock()
	defer g.mu.Unlock()
	ids := make([]string, 0, len(g.players))
	for _, exec := range g.players {
		ids = append(ids, exec.playerId)
	}
	return ids
}

// Start begins a match between playerIds, unless one is already running.
func (g *Game) Start(playerIds []string, sender string) {
	g.mu.Lock()
	defer g.mu.Unlock()
	if g.playing.Load() {
		return
	}
	if len(playerIds) != 2 {
		msg := NewMessage("start")
		msg.Error = "cannot start"
		g.send(Packet{directId: sender, body: MarshalMessage(msg)})
		return
	}

	//init data for game state: list block for player
	g.players = nil
	for _, playerId := range playerIds {
		exec := NewFrameExecutor(playerId)
		exec.listBlock = GenerateList_7bag(exec.listBlock, 1000)
		exec.frames.data[0] = NewBoardState(CreateEmptyBoard(), 0, Tetromino[exec.listBlock[0]], 0, 0, 4, true, DROPSPEED,
			make(InputBuffer), 0, false)
		g.players = append(g.players, exec)
	}
	g.players[0].opponent, g.players[1].opponent = g.players[1], g.players[0]
	g.tickFrame = 0
	g.paused = false
	g.winner = ""
	g.playing.Store(true)

	for _, exec := range g.players {
		msg := NewMessage("start")
		msg.Payload.ListBlock = exec.listBlock
		g.send(Packet{directId: exec.playerId, body: MarshalMessage(msg)})
	}
	go g.run()
}

func (g *Game) run() {
	ticker := time.NewTicker(time.Second / TICK)
	defer ticker.Stop()
	for {
		select {
		case <-ticker.C:
			if !g.tick() {
				return
			}
		case <-g.done:
			g.playing.Store(false)
			return
		}
	}
}

// tick moves both players one frame on. It returns false once the match is over.
func (g *Game) tick() bool {
	g.mu.Lock()
	defer g.mu.Unlock()
	if g.paused {
		return true
	}
	for _, exec := range g.players {
		exec.status = g.statusOf(exec)
		if err := exec.advance(g.tickFrame); errors.Is(err, ErrGameOver) {
			g.finish(exec.opponent)
			return false
		}
	}
	for _, exec := range g.players {
		if g.tickFrame%3 == 0 {
			g.sendOpponentView(exec)
		}
		if exec.needsSnapshot || g.tickFrame%snapshotEvery == 0 {
			g.sendSnapshot(exec, false)
		}
	}
	g.tickFrame++
	return true
}

func (g *Game) statusOf(exec *FrameExecutor) string {
	switch {
	case !g.isConnected(exec.playerId):
		return statusDisconnected
	case exec.isAway:
		return statusAway
	default:
		return statusHere
	}
}

func (g *Game) finish(winner *FrameExecutor) {
	g.winner = winner.playerId
	g.playing.Store(false)
	for _, exec := range g.players {
		g.sendOpponentView(exec)
		exec.missedEnd = !g.isConnected(exec.playerId)
		g.sendEnd(exec)
	}
}

func (g *Game) find(playerId string) *FrameExecutor {
	for _, exec := range g.players {
		if exec.playerId == playerId {
			return exec
		}
	}
	return nil
}

// RecordInputs takes the keys a client pressed, frame by frame.
func (g *Game) RecordInputs(playerId string, inputs []Input, latestFrame int, clientTime int64) {
	g.mu.Lock()
	defer g.mu.Unlock()
	exec := g.find(playerId)
	if exec == nil || !g.playing.Load() {
		return
	}
	exec.seen(clientTime)
	exec.recordInputs(inputs, min(latestFrame, g.tickFrame+maxInputLead))
}

// SetAway records whether a player's tab is hidden. The match goes on either way.
func (g *Game) SetAway(playerId string, isAway bool) {
	g.mu.Lock()
	defer g.mu.Unlock()
	if exec := g.find(playerId); exec != nil {
		exec.isAway = isAway
	}
}

// Resync answers a client that lost track of the match: after a frozen tab, a new
// connection or a page reload.
func (g *Game) Resync(playerId string, clientTime int64) {
	g.mu.Lock()
	defer g.mu.Unlock()
	exec := g.find(playerId)
	if exec == nil {
		return
	}
	exec.seen(clientTime)
	if g.playing.Load() {
		g.sendSnapshot(exec, true)
		return
	}
	// A finished match is shown once to whoever missed the end, then it is gone.
	if exec.missedEnd {
		exec.missedEnd = false
		g.sendSnapshot(exec, true)
		g.sendOpponentView(exec.opponent)
		g.sendEnd(exec)
	}
}

func (g *Game) SetPaused(playerId string, paused bool) {
	g.mu.Lock()
	defer g.mu.Unlock()
	if g.find(playerId) == nil || !g.playing.Load() || g.paused == paused {
		return
	}
	g.paused = paused
	msg := NewMessage("unpause")
	if paused {
		msg = NewMessage("pause")
	}
	g.send(Packet{excludeId: playerId, body: MarshalMessage(msg)})
}

// seen remembers the client's clock, so that a snapshot can carry it back and the
// client can tell how old the snapshot is.
func (exec *FrameExecutor) seen(clientTime int64) {
	exec.clientTime = clientTime
	exec.clientSeenAt = time.Now()
}

// advance plays up to the last frame the client sent, or up to the clock without it.
func (exec *FrameExecutor) advance(tickFrame int) error {
	//update current tickFrame if client inactive in sending messages
	if exec.netFrame+maxInputDelay < tickFrame {
		exec.netFrame++
	}
	return exec.computeBatchFrames(exec.frames.simFrame+1, exec.netFrame)
}

func (exec *FrameExecutor) computeBatchFrames(fromFrame, toFrame int) error {

	fq := exec.frames // frame queue

	if fromFrame > toFrame {
		return nil
	}

	for frame := fromFrame; frame <= toFrame; frame++ {

		//TODO log all frames inputBuffer here for deterministic replay
		bs, _ := fq.Get(frame)
		previous, _ := fq.Get(frame - 1)
		PropagateState(previous, bs)
		//apply garbage
		//ps.cRow cũng sẽ bị đẩy lên
		garbage := fq.GetGarbage(frame)
		bs.cancel = min(fq.GetCancel(frame)+bs.cancel, 0)
		if garbage > 0 {
			garbage, bs.cancel = max(garbage+bs.cancel, 0), min(bs.cancel+garbage, 0)
			fmt.Printf("[%s] receive %d garbage lines at frame: %d \n", exec.playerId, garbage, frame)
			TakeGarbage(garbage, bs.board)
			bs.cRow = max(1, bs.cRow-garbage)
			if garbage > 0 {
				//client ko tự đoán được garbage (cột trống là random) => gửi lại state
				exec.needsSnapshot = true
			}

			if CheckGameOver(bs.board, bs.block.shape, bs.cRow, bs.cCol) {
				fq.Forward() // keep the final board, so both players see how it ended
				return ErrGameOver
			}
		}
		if exec.status != statusHere && bs.dropSpeed == SOFT_DROP {
			//rời tab lúc đang giữ phím xuống thì client ko nhận được keyup
			bs.dropSpeed = DROPSPEED
		}
		//apply input
		input := bs.inputBuffer
		hasSpin := input[rotate] || input[rrotate]
		if len(input) > 0 {
			ApplyInputBuffer(exec.listBlock, bs, input)
		}
		//clean Input buffer
		bs.inputBuffer = InputBuffer{}
		landingRow := FindLandingPosition(bs.board, bs.block.shape, bs.cRow, bs.cCol)
		//gravity drop

		if !bs.onGround {
			bs.gravityTimer += INTERVAL
			if bs.gravityTimer >= float64(bs.dropSpeed) {
				if bs.cRow < landingRow {
					bs.cRow++
					bs.gravityTimer -= float64(bs.dropSpeed)
				}
				if bs.cRow >= landingRow {
					bs.onGround = true
				}
			}
		} else {
			bs.lockTimer += INTERVAL
		}
		//commit phase:
		if bs.onGround {
			if bs.cRow < landingRow {
				bs.onGround = false
				bs.lockTimer = 0

			}
			if bs.lockTimer >= LOCKDELAY {
				PlaceBlock(bs.board, bs.block.shape, bs.cRow, bs.cCol)
				//clear lines then reset timer spawn new piece(block)
				lines := ClearLines(bs.board)
				bs.countPiece(lines)
				b2bType := "none"
				if hasSpin {
					b2bType = fmt.Sprintf("spin-%t:%d", hasSpin, lines)
				}
				if lines == 4 {
					b2bType = "clear4"
				}

				if bs.b2b != b2bType {
					bs.b2b = b2bType
				}
				if lines > 0 {
					perfect := isPerfect(bs.board)
					b2bFlag := (bs.b2b == b2bType) && (bs.b2b != "none")
					bs.b2b = b2bType
					garbageSent := CalculateGarbageRows(lines, hasSpin, bs.combo, b2bFlag, perfect)
					bs.send += garbageSent
					fq.CancelGarbage(frame, garbageSent)
					bs.combo++
				} else {
					bs.b2b = "none"
					bs.combo = 0
					//TODO combo-end here starting send garbage (delay in 45 frame from this frame )
					// send message to client
					if bs.send > 0 {
						fmt.Printf("[%s] send garbage at frame: %d \n", exec.playerId, frame)
						exec.opponent.receiveGarbage(Attack{lines: bs.send, atFrame: frame})
					}
					bs.send = 0
				}

				SpawnNewPiece(exec.listBlock, bs)
				//check game over
				if CheckGameOver(bs.board, bs.block.shape, bs.cRow, bs.cCol) {
					fq.Forward()
					return ErrGameOver
				}
			}
		}

		fq.Forward()
	}

	return nil
}

// recordInputs stores the keys at their frames and moves netFrame on.
func (exec *FrameExecutor) recordInputs(inputs []Input, latestFrame int) {
	//ghi nhận lại inputBuffer và kể cả tickFrame ko có inputBuffer của client
	//=> để server biết được cần phải update state tới tickFrame nào
	for _, input := range inputs {
		ps, err := exec.frames.Get(input.Frame)
		if err != nil || input.Frame <= exec.frames.simFrame {
			// That frame is already played or too far off. The client has to drop the keys too.
			if len(input.Keys) > 0 {
				log.Printf("[%s] input at frame %d rejected, server is at %d", exec.playerId, input.Frame, exec.frames.simFrame)
				exec.needsSnapshot = true
			}
			continue
		}
		ps.inputBuffer = InputBuffer{}
		for _, keyEvent := range input.Keys {
			ps.inputBuffer[key(keyEvent)] = true
		}
	}
	exec.netFrame = max(exec.netFrame, latestFrame)
}

func (exec *FrameExecutor) receiveGarbage(atk Attack) {
	// Never land it on a frame this player has already played.
	atFrame := max(atk.atFrame, exec.frames.simFrame-INCOMING+1)
	if err := exec.frames.GarbageUpcoming(atFrame, atk.lines); err != nil {
		log.Printf("[%s] lost %d garbage lines: %s", exec.playerId, atk.lines, err)
	}
}
