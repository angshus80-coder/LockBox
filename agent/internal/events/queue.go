package events

import (
	"bufio"
	"encoding/json"
	"os"
	"sync"
	"time"

	"github.com/google/uuid"
)

type Event struct {
	ID            string         `json:"id,omitempty"`
	EventType     string         `json:"eventType"`
	EventCategory string         `json:"eventCategory"`
	Message       string         `json:"message"`
	Metadata      map[string]any `json:"metadata"`
	CreatedAt     string         `json:"createdAt"`
}

type Sender interface {
	SendEvents([]Event) error
}

type Queue struct {
	path string
	mu   sync.Mutex
}

const maxQueueBytes int64 = 10 * 1024 * 1024

func New(path string) *Queue {
	return &Queue{path: path}
}

func NewEvent(eventType, category, message string, metadata map[string]any) Event {
	return Event{
		ID:            uuid.NewString(),
		EventType:     eventType,
		EventCategory: category,
		Message:       message,
		Metadata:      metadata,
		CreatedAt:     time.Now().UTC().Format(time.RFC3339),
	}
}

func (q *Queue) Add(event Event) error {
	q.mu.Lock()
	defer q.mu.Unlock()
	if event.ID == "" {
		event.ID = uuid.NewString()
	}
	if event.CreatedAt == "" {
		event.CreatedAt = time.Now().UTC().Format(time.RFC3339)
	}
	if info, err := os.Stat(q.path); err == nil && info.Size() > maxQueueBytes {
		_ = os.WriteFile(q.path, []byte{}, 0600)
	}
	file, err := os.OpenFile(q.path, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0600)
	if err != nil {
		return err
	}
	defer file.Close()
	data, err := json.Marshal(event)
	if err != nil {
		return err
	}
	_, err = file.Write(append(data, '\n'))
	return err
}

func (q *Queue) LoadPending() ([]Event, error) {
	q.mu.Lock()
	defer q.mu.Unlock()
	file, err := os.OpenFile(q.path, os.O_CREATE|os.O_RDONLY, 0600)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	var items []Event
	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		var item Event
		if err := json.Unmarshal(scanner.Bytes(), &item); err == nil {
			items = append(items, item)
		}
	}
	return items, scanner.Err()
}

func (q *Queue) ClearAll() error {
	q.mu.Lock()
	defer q.mu.Unlock()
	return os.WriteFile(q.path, []byte{}, 0600)
}

func (q *Queue) Flush(sender Sender) error {
	items, err := q.LoadPending()
	if err != nil || len(items) == 0 {
		return err
	}
	if err := sender.SendEvents(items); err != nil {
		return err
	}
	return q.ClearAll()
}
