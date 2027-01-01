package game

import "time"

// SnapshotDTO is everything a client needs to carry on a player's side from Frame.
type SnapshotDTO struct {
	Frame     int     `json:"frame"` // the last frame the state includes
	Tick      int     `json:"tick"`  // the server clock, a few frames ahead when inputs are late
	Paused    bool    `json:"paused"`
	Board     [][]int `json:"board"`
	Block     [][]int `json:"block"`
	Form      int     `json:"form"`
	CRow      int     `json:"cRow"`
	CCol      int     `json:"cCol"`
	BlockIdx  int     `json:"blockIndex"`
	HoldBlock int     `json:"holdBlock"`
	CanHold   bool    `json:"canHold"`
	OnGround  bool    `json:"onGround"`
	DropSpeed float64 `json:"dropSpeed"`
	Gravity   float64 `json:"gravityTime"`
	Lock      float64 `json:"lockTime"`
	Lines     int     `json:"lines"`
	Pieces    int     `json:"pieces"`
	Score     int     `json:"score"`
}

// sendSnapshot gives a player their own side. withList adds the piece list, which a
// reloaded page no longer has.
func (g *Game) sendSnapshot(exec *FrameExecutor, withList bool) {
	exec.needsSnapshot = false
	bs := exec.current()
	msg := NewMessage("snapshot")
	msg.Payload.Snapshot = &SnapshotDTO{
		Frame:     exec.frames.simFrame,
		Tick:      g.tickFrame,
		Paused:    g.paused,
		Board:     bs.board,
		Block:     bs.block.shape,
		Form:      bs.block.form,
		CRow:      bs.cRow,
		CCol:      bs.cCol,
		BlockIdx:  bs.blockIndex,
		HoldBlock: bs.holdBlock,
		CanHold:   bs.canHold,
		OnGround:  bs.onGround,
		DropSpeed: bs.dropSpeed,
		Gravity:   bs.gravityTimer,
		Lock:      bs.lockTimer,
		Lines:     bs.lines,
		Pieces:    bs.pieces,
		Score:     bs.score,
	}
	if withList {
		msg.Payload.ListBlock = exec.listBlock
	}
	if exec.clientTime != 0 {
		msg.Timestamp = exec.clientTime + time.Since(exec.clientSeenAt).Milliseconds()
	}
	g.send(Packet{directId: exec.playerId, body: MarshalMessage(msg)})
}

// sendOpponentView shows a player's board to the other one.
func (g *Game) sendOpponentView(exec *FrameExecutor) {
	bs := exec.current()
	msg := NewMessage("opponent")
	msg.Payload.BoardState = BoardStateDTO{bs.board, bs.block.shape, bs.cRow, bs.cCol}
	msg.Payload.LatestFrame = exec.frames.simFrame
	msg.Payload.Status = exec.status
	g.send(Packet{directId: exec.opponent.playerId, body: MarshalMessage(msg)})
}

func (g *Game) sendEnd(exec *FrameExecutor) {
	msg := NewMessage("gameover")
	msg.PlayerId = g.winner
	g.send(Packet{directId: exec.playerId, body: MarshalMessage(msg)})
}

func (exec *FrameExecutor) current() *BoardState {
	bs, _ := exec.frames.Get(exec.frames.simFrame) // always in range
	return bs
}
