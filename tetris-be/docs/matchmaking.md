# Matchmaking: ghép người chơi vào phòng

Tài liệu nghiên cứu, viết ngày 25/12/2026. Chưa có code matchmaking nào được thêm vào BE.

## Kết luận

- **Tự viết trong Go, chạy ngay trong process hiện tại.** Một hàng đợi trong bộ nhớ, mỗi giây quét một lần. Game chỉ có 1v1 và một server, nên chưa cần Open Match, Nakama hay Redis.
- **Bước đầu ghép theo thứ tự vào hàng (FIFO).** BE chưa có tài khoản, chưa có database và chưa ghi ai thắng, nên chưa có gì để tính trình độ.
- **Khi đã có rating thì dùng "cửa sổ nới dần".** Lúc đầu chỉ ghép người gần trình, chờ càng lâu thì chấp nhận chênh lệch càng lớn. Rating nên dùng Glicko-2.
- **Luôn có lối ra khi vắng người.** Sau khoảng 30 giây, cho người chơi chọn chờ tiếp, mời bạn bằng link, hoặc đấu bot (khi có bot).
- **Sửa phòng trước.** Phòng hiện nhận cả người thứ ba, và server có thể crash khi một client nhận chậm. Xem [Cần sửa trước](#cần-sửa-trước).

## BE hiện tại

Người chơi tự tạo phòng (`POST /rooms`), hoặc chọn phòng từ danh sách hay link, rồi mở `/ws/match?roomid=…&playerid=…`. Chưa có hàng đợi hay nút "tìm trận".

Những phần dùng lại được: `RoomManager.CreateRoom`, vòng đời phòng trong `Room.listenAndServe`, và luồng `ready` rồi `start` sau khi đủ hai người.

### Cần sửa trước

Đã chạy thử từng lỗi trên một bản sao của BE:

| Lỗi | Kết quả chạy thử | Ảnh hưởng tới matchmaking |
| --- | --- | --- |
| `/ws/match` không kiểm tra phòng đầy | Người thứ ba vào được, phòng có 3 người | Người lạ có thể chen vào trận vừa ghép |
| `JoinRoom` không giữ chỗ | 6 request cùng lúc vào một phòng trống đều nhận 202 | Hai người được hứa cùng một chỗ |
| `close(pConn.send)` chạy hai lần khi client nhận chậm rồi ngắt (`room.go`, nhánh `broadcast` và nhánh `leave`) | `panic: close of closed channel`, làm chết cả server | Một người mạng yếu làm hỏng mọi trận |
| Phòng không ai kết nối thì không bao giờ bị xóa | 50 phòng tạo ra, sau 3 giây còn đủ 50. Code không có timeout nào | Mỗi lần ghép hụt để lại một phòng rác |
| `playerid` do client tự khai | Kết nối thứ hai cùng ID thay chỗ kết nối đầu | Có thể chiếm chỗ của người khác |
| `CreateMockRoom` vẫn chạy trong `/ws/match` | Phòng không tồn tại vẫn kết nối được | Mã phòng sai hoặc hết hạn vẫn mở ra phòng mới |

Ngoài ra, `joinRoomHandler` thiếu `return` sau khi trả lỗi, nên phòng đầy nhận 409 kèm hai JSON dính nhau. Bộ test trong `cmd/tetris` hiện không biên dịch được, vì `rooms_test.go` còn dùng kiểu map cũ của `PlayerConns`.

## Các game và dịch vụ khác làm thế nào

| Nơi | Cách ghép | Điều đáng học |
| --- | --- | --- |
| Chess.com [1] | Bắt đầu với chênh lệch ±25, không có ai thì nới ±50 rồi rộng dần. Khi nhiều người hợp như nhau, ưu tiên người chờ lâu nhất | Đúng mô hình cần cho 1v1 |
| Lichess [2][3] | Gom người theo đợt rồi ghép cả nhóm sao cho tổng điểm chênh nhỏ nhất. Mỗi đợt bị lỡ được cộng 12 điểm ưu tiên | Ghép theo đợt cho cặp đẹp hơn, nhưng cần đông người |
| TETR.IO [4] | Tetra League là 1v1 xếp hạng, rating dựa trên Glicko-2, thắng 3, 5 hoặc 7 ván tùy hạng | Cùng thể loại. Người mới phải chơi ít nhất 10 trận mới hiện rating |
| GameLift FlexMatch [5] | Luật có các bước nới. Ví dụ chênh 5, sau 15 giây thành 10, sau 25 giây thành 20 | Các mốc nới nên là cấu hình, dễ chỉnh |
| PlayFab [6] | Nới đều mỗi 5 giây, và có thể bỏ hẳn luật trình độ sau 30 giây | Thà có trận lệch còn hơn không có trận |
| Nakama [7] | Mỗi người gửi một ticket. Mất kết nối thì ticket bị hủy. Ghép xong server báo cho client, client tự vào trận | Luồng ticket khớp với WebSocket đang dùng |

Không tìm thấy nguồn chính thức nào nói TETR.IO nới khoảng trình độ ra sao khi chờ lâu.

Khi ít người chơi:

- **Đừng tách nhiều hàng đợi.** Khi có người xin thêm chế độ 1v1 thường cho TETR.IO, một người chơi khác phản hồi rằng lượng người quá ít và hàng thứ hai sẽ làm Tetra League chờ lâu hơn [8]. Đây là ý kiến cộng đồng, không phải của nhà phát triển.
- **Bot là cách lấp chỗ phổ biến.** Battlefield 6 dùng bot để trận bắt đầu được ở vùng ít người [9]. Nên ghi rõ đối thủ là bot.
- **Cân trình không phải mục tiêu duy nhất.** Nghiên cứu EOMM trên một game PvP của EA thấy người thua ba trận liền có tỉ lệ bỏ game 5,1%, so với 2,6–2,7% ở nhóm thấp nhất [10]. Thuật toán của họ chỉ hơn ghép theo trình độ 0,3–1,1% người ở lại, nên chưa đáng làm cho game này.

## Chọn thuật toán

Đã mô phỏng 20.000 người chơi cho mỗi ô. Giả định: trình độ phân bố chuẩn quanh 1500 (độ lệch 300), người chơi bỏ cuộc sau 2 phút, quét mỗi giây.

| Người vào hàng | Cách ghép | Bỏ cuộc | 90% chờ dưới | Chênh lệch trung vị |
| --- | --- | --- | --- | --- |
| 2 người/phút | FIFO | 0,8% | 47 giây | 280 |
| | Nới dần | 1,0% | 50 giây | 226 |
| | Cố định ±100 | 35,9% | 89 giây | 48 |
| 10 người/phút | FIFO | 0,0% | 10 giây | 276 |
| | Nới dần | 0,0% | 24 giây | 126 |
| | Cố định ±100 | 5,9% | 54 giây | 48 |
| 60 người/phút | FIFO | 0,0% | 2 giây | 228 |
| | Nới dần | 0,0% | 7 giây | 69 |
| | Cố định ±100 | 0,7% | 11 giây | 46 |

Thời gian chờ chỉ tính những người được ghép. "Nới dần" ở đây là ±100, cộng 10 điểm mỗi giây, và sau 45 giây thì ghép với bất kỳ ai. Theo công thức Elo, chênh 280 điểm nghĩa là bên mạnh thắng khoảng 83%, còn 126 điểm là 67%.

- Cố định khoảng trình độ là lựa chọn tệ khi ít người, vì hơn một phần ba bỏ cuộc.
- Ở 2 người/phút, nới dần gần như không hơn FIFO. Vì vậy chưa có rating cũng không mất gì nhiều lúc đầu.
- Từ khoảng 10 người/phút, nới dần giảm hơn một nửa chênh lệch mà không ai phải bỏ cuộc.

Ở 0,5 người/phút, cả FIFO và nới dần đều có 22,6% người bỏ cuộc. Không thuật toán nào sửa được việc thiếu người, chỉ có bot và link mời.

## Thiết kế đề xuất

### Luồng

1. Client mở `GET /ws/queue`. Server tạo một ticket cho người chơi.
2. Mỗi giây server quét hàng đợi, bắt đầu từ người chờ lâu nhất.
3. Ghép được một cặp thì server tạo phòng, ghi sẵn hai `playerid` được phép vào, rồi gửi `matched` cho cả hai.
4. Client đóng hàng đợi và mở `/ws/match` như hiện nay.
5. Nếu sau 10 giây có người chưa vào, server xóa phòng. Người đã vào được trả lại hàng đợi với thời điểm chờ ban đầu, nên không mất lượt.

Dùng WebSocket cho hàng đợi vì BE đã có sẵn, và mất kết nối là tự hủy ticket, giống Nakama. Proxy `/api` của FE cũng đã cho WebSocket đi qua.

```json
{ "type": "queued" }
{ "type": "matched", "payload": { "roomId": "aB3xZ", "opponent": "player-2", "token": "…" } }
{ "type": "queue-timeout" }
```

`token` là mã ngẫu nhiên dùng một lần, chứng minh đúng người được ghép. OWASP khuyên không để token trong URL vì có thể lọt vào log, nên gửi nó trong message đầu tiên của `/ws/match` [11]. OWASP cũng khuyên kiểm tra `Origin`, trong khi `CheckOrigin` hiện luôn trả về `true`.

### Hàng đợi

Đoạn dưới đã được biên dịch và chạy test với `-race`, gồm cả 8 goroutine thêm và ghép cùng lúc: không ai bị ghép hai lần. Nên đặt trong package mới `internal/matchmaking`.

```go
package matchmaking

import (
	"math"
	"sort"
	"sync"
	"time"
)

type Ticket struct {
	PlayerID   string
	Rating     float64
	EnqueuedAt time.Time
}

type Queue struct {
	mu      sync.Mutex
	tickets map[string]Ticket // map[playerId]: mỗi player chỉ có 1 ticket
	window  func(wait time.Duration) float64
}

func NewQueue(window func(time.Duration) float64) *Queue {
	return &Queue{tickets: map[string]Ticket{}, window: window}
}

// Add trả về false nếu player đã ở trong hàng đợi.
func (q *Queue) Add(t Ticket) bool {
	q.mu.Lock()
	defer q.mu.Unlock()
	if _, ok := q.tickets[t.PlayerID]; ok {
		return false
	}
	q.tickets[t.PlayerID] = t
	return true
}

func (q *Queue) Remove(playerID string) {
	q.mu.Lock()
	defer q.mu.Unlock()
	delete(q.tickets, playerID)
}

// Match ghép các cặp hợp lệ và lấy họ ra khỏi hàng đợi trong cùng một lần khóa,
// nên không ai bị ghép vào hai trận.
func (q *Queue) Match(now time.Time) [][2]Ticket {
	q.mu.Lock()
	defer q.mu.Unlock()

	waiting := make([]Ticket, 0, len(q.tickets))
	for _, t := range q.tickets {
		waiting = append(waiting, t)
	}
	sort.Slice(waiting, func(i, j int) bool {
		return waiting[i].EnqueuedAt.Before(waiting[j].EnqueuedAt)
	})

	var pairs [][2]Ticket
	for i, a := range waiting {
		if _, ok := q.tickets[a.PlayerID]; !ok {
			continue // đã được ghép với người chờ lâu hơn
		}
		best, bestDiff := -1, math.Inf(1)
		for j := i + 1; j < len(waiting); j++ {
			b := waiting[j]
			if _, ok := q.tickets[b.PlayerID]; !ok {
				continue
			}
			diff := math.Abs(a.Rating - b.Rating)
			if diff <= q.window(now.Sub(a.EnqueuedAt)) && diff < bestDiff {
				best, bestDiff = j, diff
			}
		}
		if best >= 0 {
			b := waiting[best]
			delete(q.tickets, a.PlayerID)
			delete(q.tickets, b.PlayerID)
			pairs = append(pairs, [2]Ticket{a, b})
		}
	}
	return pairs
}
```

Với FIFO, hàm `window` luôn trả về `math.Inf(1)` và mọi `Rating` bằng nhau, nên mỗi người được ghép với người đến ngay sau. Khi có rating, chỉ cần đổi hàm:

```go
func window(wait time.Duration) float64 {
	if wait >= 45*time.Second {
		return math.Inf(1)
	}
	return 100 + 10*wait.Seconds()
}
```

Code lấy cửa sổ của người chờ lâu hơn. Người mới vào vì thế có thể gặp ngay đối thủ lệch trình. Lichess chặt hơn, dùng mức ưu tiên thấp hơn trong hai người [3], nhưng cách đó làm hàng ít người chờ lâu thêm.

Mỗi lượt quét là O(n²). Trường hợp xấu nhất với 1.000 người mà không ghép được ai mất khoảng 50 ms trên máy thử, đủ cho chu kỳ một giây.

### Rating

Glicko-2 lưu thêm độ không chắc chắn (RD) bên cạnh điểm, nên hợp với người mới và người lâu không chơi. Giá trị ban đầu là 1500, RD 350, volatility 0,06, và τ nên từ 0,3 đến 1,2 [12]. Tác giả thiết kế nó cho mỗi kỳ tính điểm khoảng 10–15 trận một người, nên cập nhật sau từng trận chỉ là cách làm gần đúng.

Trước khi làm rating, BE cần ba thứ: ID người chơi ổn định và không giả được, nơi lưu kết quả, và message `gameover` có người thắng thật (hiện đang gửi chuỗi `"winner id"`).

## Khi nào mới cần công cụ ngoài

| Công cụ | Khi nào hợp | Vì sao chưa dùng |
| --- | --- | --- |
| minimatch [13] | Cần API kiểu Open Match trong một process Go, có thể mở rộng bằng Redis | Kéo thêm gRPC và ticket protobuf cho một bài toán khoảng 80 dòng code |
| Nakama [7] | Muốn có sẵn cả tài khoản, bạn bè, bảng xếp hạng | Phải chuyển BE sang mô hình của Nakama |
| Open Match [14] | Nhiều server game, luật phức tạp, đã có Kubernetes | Quá nặng cho một server |

Khi chạy nhiều server BE, hàng đợi phải chuyển ra nơi dùng chung như Redis. Người chơi cũng phải được dẫn tới đúng server giữ phòng, vì phòng nằm trong bộ nhớ.

## Thứ tự làm

1. Sửa các lỗi phòng ở trên và cho bộ test biên dịch lại được.
2. Thêm `internal/matchmaking`, `/ws/queue`, giữ chỗ và hạn 10 giây. Ghép FIFO.
3. Thêm nút "Tìm trận" ở FE, kèm hủy, thời gian đã chờ và lựa chọn sau 30 giây.
4. Ghi số đo: thời gian chờ, tỉ lệ hủy, số người trong hàng. Dùng chúng để chỉnh các mốc nới.
5. Thêm bot khi vắng người.
6. Thêm tài khoản, lưu kết quả, Glicko-2, rồi đổi `window` sang nới dần.

Các con số 10, 30, 45 giây và ±100 là điểm khởi đầu, chưa đo trên người chơi thật.

## Nguồn

1. Chess.com, [How does matchmaking work in Live Chess?](https://support.chess.com/en/articles/8639319-how-does-matchmaking-work-in-live-chess)
2. Blog của một người chơi Lichess, [Pools and wave pairings](https://play.sah.md/blog/U7Dl-C0AADEAXTRm/pools-and-wave-pairings) (có thể đã cũ)
3. Mã nguồn Lichess, [MatchMaking.scala](https://github.com/lichess-org/lila/blob/master/modules/pool/src/main/MatchMaking.scala)
4. Tetris Wiki, [TETR.IO](https://tetris.wiki/TETR.IO)
5. AWS, [FlexMatch: allow requirements to relax over time](https://docs.aws.amazon.com/gameliftservers/latest/flexmatchguide/match-rulesets-components-expansion.html)
6. Microsoft, [PlayFab matchmaking configuration examples](https://learn.microsoft.com/en-us/gaming/playfab/multiplayer/matchmaking/config-examples)
7. Heroic Labs, [Nakama matchmaker](https://heroiclabs.com/docs/nakama/concepts/multiplayer/matchmaker/) và [mã nguồn Go](https://github.com/heroiclabs/nakama/blob/c812e99e56484ad37451ec70d3328a788f250c71/server/matchmaker.go)
8. TETR.IO issues, [Casual 1 vs 1 Matchmaking Mode](https://github.com/tetrio/issues/issues/699)
9. FRVR, [Battlefield 6 lead on bots](https://frvr.com/blog/battlefield-6-lead-says-the-games-frequent-bots-stop-you-waiting-possibly-forever-for-matches-and-fans-need-to-stick-it-out/)
10. Chen và cộng sự, 2017, [EOMM: An Engagement Optimized Matchmaking Framework](https://arxiv.org/pdf/1702.06820)
11. OWASP, [WebSocket Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet)
12. Mark Glickman, [Example of the Glicko-2 system](https://www.glicko.net/glicko/glicko2.pdf)
13. castaneai, [minimatch](https://pkg.go.dev/github.com/castaneai/minimatch)
14. Google Cloud, [Open Match](https://cloud.google.com/blog/products/open-source/open-match-flexible-and-extensible-matchmaking-for-games)
