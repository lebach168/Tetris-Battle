package game

import (
	"encoding/json"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// testMatch is a running match that is ticked by hand.
type testMatch struct {
	*Game
	sent         []Packet
	disconnected map[string]bool
}

func newTestMatch(t *testing.T) *testMatch {
	t.Helper()
	m := &testMatch{disconnected: map[string]bool{}}
	done := make(chan struct{})
	m.Game = NewGame(
		func(p Packet) { m.sent = append(m.sent, p) },
		func(id string) bool { return !m.disconnected[id] },
		done,
	)
	m.Start([]string{"a", "b"}, "a")
	close(done) // stops the real clock
	require.Eventually(t, func() bool { return !m.IsPlaying() }, time.Second, time.Millisecond)
	m.playing.Store(true)
	return m
}

func (m *testMatch) tickTimes(n int) {
	for range n {
		m.tick()
	}
}

func (m *testMatch) messages(t *testing.T, playerId, kind string) []Message {
	t.Helper()
	var found []Message
	for _, p := range m.sent {
		var msg Message
		require.NoError(t, json.Unmarshal(p.body, &msg))
		if p.directId == playerId && msg.Type == kind {
			found = append(found, msg)
		}
	}
	return found
}

func countCells(board [][]int, value int) int {
	n := 0
	for _, row := range board {
		for _, cell := range row {
			if cell == value {
				n++
			}
		}
	}
	return n
}

func TestMatchGoesOnWithoutInputs(t *testing.T) {
	m := newTestMatch(t)
	m.tickTimes(300)
	assert.InDelta(t, 300, m.find("a").frames.simFrame, maxInputDelay+2)
	assert.GreaterOrEqual(t, len(m.messages(t, "a", "snapshot")), 10, "one snapshot a second")
}

func TestGarbageReachesItsOwner(t *testing.T) {
	m := newTestMatch(t)
	m.tickTimes(10)
	m.find("a").receiveGarbage(Attack{lines: 2, atFrame: m.find("b").frames.simFrame})
	m.sent = nil
	m.tickTimes(INCOMING + 1)

	snapshots := m.messages(t, "a", "snapshot")
	require.NotEmpty(t, snapshots)
	last := snapshots[len(snapshots)-1].Payload.Snapshot
	assert.Equal(t, 2*(BOARD_WIDTH-1), countCells(last.Board, 8))
}

func TestInputs(t *testing.T) {
	t.Run("a key moves only its own player", func(t *testing.T) {
		m := newTestMatch(t)
		m.RecordInputs("a", []Input{{Keys: []string{"left"}, Frame: 1}}, 2, 0)
		m.tickTimes(2)
		assert.Equal(t, 3, m.find("a").current().cCol)
		assert.Equal(t, 4, m.find("b").current().cCol)
	})
	t.Run("a late key is refused and the client corrected", func(t *testing.T) {
		m := newTestMatch(t)
		m.tickTimes(40)
		m.sent = nil
		m.RecordInputs("a", []Input{{Keys: []string{"left"}, Frame: 10}}, 10, 0)
		m.tickTimes(1)
		assert.Len(t, m.messages(t, "a", "snapshot"), 1)
		m.tickTimes(QUEUE_SIZE) // the frame buffer comes round to the same slot
		assert.Equal(t, 4, m.find("a").current().cCol)
	})
	t.Run("a stranger or a wild frame number is harmless", func(t *testing.T) {
		m := newTestMatch(t)
		m.RecordInputs("nobody", []Input{{Keys: []string{"left"}, Frame: 1}}, 1, 0)
		m.Resync("nobody", 0)
		m.RecordInputs("a", []Input{{Keys: []string{"left"}, Frame: -7}, {Keys: nil, Frame: 1 << 40}}, 1<<40, 0)
		m.tickTimes(1)
		assert.LessOrEqual(t, m.find("a").frames.simFrame, maxInputLead)
	})
}

func TestLeavingTheTab(t *testing.T) {
	m := newTestMatch(t)
	m.RecordInputs("a", []Input{{Keys: []string{"down"}, Frame: 1}}, 2, 0)
	m.tickTimes(2)
	require.EqualValues(t, SOFT_DROP, m.find("a").current().dropSpeed)

	m.SetAway("a", true)
	m.tickTimes(20)
	assert.Equal(t, DROPSPEED, m.find("a").current().dropSpeed, "a held key must not stay down")
	views := m.messages(t, "b", "opponent")
	assert.Equal(t, statusAway, views[len(views)-1].Payload.Status)

	m.disconnected["a"] = true
	m.tickTimes(3)
	views = m.messages(t, "b", "opponent")
	assert.Equal(t, statusDisconnected, views[len(views)-1].Payload.Status)
}

func TestResync(t *testing.T) {
	m := newTestMatch(t)
	m.tickTimes(50)
	m.sent = nil
	m.Resync("a", 1000)
	snapshots := m.messages(t, "a", "snapshot")
	require.Len(t, snapshots, 1)
	assert.Len(t, snapshots[0].Payload.ListBlock, len(m.find("a").listBlock))
	assert.Equal(t, 50, snapshots[0].Payload.Snapshot.Tick)
	assert.InDelta(t, 1000, snapshots[0].Timestamp, 100)
}

func TestPause(t *testing.T) {
	m := newTestMatch(t)
	m.tickTimes(10)
	m.SetPaused("a", true)
	m.SetPaused("a", true)
	m.tickTimes(10)
	assert.Equal(t, 10, m.tickFrame)
	m.SetPaused("b", false)
	m.tickTimes(1)
	assert.Equal(t, 11, m.tickFrame)
}

func TestGameOver(t *testing.T) {
	m := newTestMatch(t)
	a := m.find("a")
	for i := 1; m.IsPlaying() && i < 2000; i++ {
		m.RecordInputs("a", []Input{{Keys: []string{"space"}, Frame: a.frames.simFrame + 1}}, a.frames.simFrame+1, 0)
		m.disconnected["a"] = i > 5
		m.tickTimes(1)
	}
	require.False(t, m.IsPlaying())
	for _, id := range []string{"a", "b"} {
		ends := m.messages(t, id, "gameover")
		require.Len(t, ends, 1)
		assert.Equal(t, "b", ends[0].PlayerId)
	}

	// Player a was gone, so they see the end once after coming back.
	m.sent = nil
	m.Resync("b", 0)
	assert.Empty(t, m.sent)
	m.Resync("a", 0)
	m.Resync("a", 0)
	assert.Len(t, m.messages(t, "a", "gameover"), 1)
}

func TestRoomLifetime(t *testing.T) {
	old := emptyRoomGrace
	emptyRoomGrace = 50 * time.Millisecond
	t.Cleanup(func() { emptyRoomGrace = old })

	open := func() (*Room, []*PlayerConn) {
		r := NewRoom("R", "", func() {})
		go r.listenAndServe()
		conns := []*PlayerConn{NewPlayerConn("a", r, nil), NewPlayerConn("b", r, nil)}
		for _, c := range conns {
			r.join <- c
		}
		require.Eventually(t, func() bool { return len(r.connectedIDs()) == 2 }, time.Second, time.Millisecond)
		return r, conns
	}
	isOpen := func(r *Room) bool {
		select {
		case <-r.stop:
			return false
		default:
			return true
		}
	}

	t.Run("closes at once without a match", func(t *testing.T) {
		r, conns := open()
		for _, c := range conns {
			r.leave <- c
		}
		require.Eventually(t, func() bool { return !isOpen(r) }, 40*time.Millisecond, time.Millisecond)
	})
	t.Run("waits for the players of a running match", func(t *testing.T) {
		r, conns := open()
		r.game.Start(r.connectedIDs(), "a")
		for _, c := range conns {
			r.leave <- c
		}
		time.Sleep(10 * time.Millisecond)
		assert.True(t, isOpen(r))
		assert.Len(t, r.ToDTO().Players, 2, "their seats stay taken")

		back := NewPlayerConn("a", r, nil)
		r.join <- back
		time.Sleep(80 * time.Millisecond)
		assert.True(t, isOpen(r), "someone came back in time")
		r.leave <- back
		require.Eventually(t, func() bool { return !isOpen(r) }, time.Second, time.Millisecond)
		require.Eventually(t, func() bool { return !r.game.IsPlaying() }, time.Second, time.Millisecond)
	})
}
