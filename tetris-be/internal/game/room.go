package game

import (
	"crypto/rand"
	"log"
	"maps"
	"math/big"
	"slices"
	"sync"
	"time"
)

const letters = "abcdefghijklmnopqrstxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"

type Room struct {
	ID          string
	Key         string
	PlayerConns map[string]*PlayerConn // map[playerId] *PlayerConn
	mu          sync.RWMutex           // guards PlayerConns: the room goroutine writes it, the lobby reads it
	join        chan *PlayerConn
	leave       chan *PlayerConn
	broadcast   chan Packet
	game        *Game

	stop          chan struct{}
	callbackClose func()
}

type Packet struct {
	directId  string //direct message to playerid
	excludeId string // broadcast all exclude playerid // else this field and directid empty then broadcast all
	body      []byte
}

// How long an empty room waits for its players while their match is running.
var emptyRoomGrace = 60 * time.Second

func (r *Room) listenAndServe() {
	defer r.callbackClose()
	defer close(r.stop)

	var closeC <-chan time.Time // set while everyone is gone
	for {
		select {
		case pConn := <-r.join:
			r.mu.Lock()
			r.PlayerConns[pConn.ID] = pConn
			r.mu.Unlock()
			closeC = nil
			log.Printf("[ws][room:%s] %s joined, num players: %v ", r.ID, pConn.ID, len(r.PlayerConns))

		case pConn := <-r.leave:
			r.drop(pConn)

		case msg := <-r.broadcast:
			for _, pConn := range r.PlayerConns {
				if msg.directId != "" {
					if pConn.ID != msg.directId {
						continue
					}
				} else if pConn.ID == msg.excludeId {
					continue
				}
				select {
				case pConn.send <- msg.body:
				default: //send channel is blocked
					log.Printf("Drop message for %s: outbound full", pConn.ID)
					r.drop(pConn)
				}
			}

		case <-closeC:
			return
		}

		if len(r.PlayerConns) == 0 && closeC == nil {
			if !r.game.IsPlaying() {
				return
			}
			closeC = time.After(emptyRoomGrace)
		}
	}
}

// drop takes a connection out of the room. A newer connection of the same player stays.
func (r *Room) drop(pConn *PlayerConn) {
	if r.PlayerConns[pConn.ID] == pConn {
		r.mu.Lock()
		delete(r.PlayerConns, pConn.ID)
		r.mu.Unlock()
	}
	if !pConn.isClosed {
		pConn.isClosed = true
		close(pConn.send)
	}
}

func (r *Room) connectedIDs() []string {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return slices.Sorted(maps.Keys(r.PlayerConns))
}

func (r *Room) isConnected(playerId string) bool {
	r.mu.RLock()
	defer r.mu.RUnlock()
	_, ok := r.PlayerConns[playerId]
	return ok
}

// post hands a packet to the room goroutine, or drops it when the room is closed.
func (r *Room) post(packet Packet) {
	select {
	case r.broadcast <- packet:
	case <-r.stop:
	}
}

func GenerateID(n int) (string, error) {
	b := make([]byte, n)
	for i := range b {
		num, err := rand.Int(rand.Reader, big.NewInt(int64(len(letters))))
		if err != nil {
			return "", err
		}
		b[i] = letters[num.Int64()]
	}
	return string(b), nil
}
func NewRoom(roomID, key string, close func()) *Room {
	r := &Room{
		ID:            roomID,
		Key:           key,
		PlayerConns:   make(map[string]*PlayerConn),
		join:          make(chan *PlayerConn),
		leave:         make(chan *PlayerConn),
		broadcast:     make(chan Packet, 32),
		stop:          make(chan struct{}),
		callbackClose: close,
	}
	r.game = NewGame(r.post, r.isConnected, r.stop)
	return r
}
