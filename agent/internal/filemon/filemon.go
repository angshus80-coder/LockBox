package filemon

import (
	"os"
	"path/filepath"
	"strings"
	"sync"

	"github.com/fsnotify/fsnotify"

	"lockbox-agent/internal/events"
)

type Monitor struct {
	mu      sync.Mutex
	watcher *fsnotify.Watcher
	done    chan struct{}
	queue   *events.Queue
}

func New(queue *events.Queue) *Monitor {
	return &Monitor{queue: queue}
}

func (m *Monitor) StartMonitoring(paths []string) {
	m.RestartMonitoring(paths)
}

func (m *Monitor) StopMonitoring() {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.watcher != nil {
		close(m.done)
		_ = m.watcher.Close()
		m.watcher = nil
		_ = m.queue.Add(events.NewEvent("FILE_MONITOR_STOPPED", "FILE", "File monitoring stopped", map[string]any{}))
	}
}

func (m *Monitor) RestartMonitoring(paths []string) {
	m.StopMonitoring()
	paths = cleanPaths(paths)
	if len(paths) == 0 {
		_ = m.queue.Add(events.NewEvent("FILE_MONITOR_NO_PATHS", "FILE", "File monitoring is enabled but no monitor paths are configured", map[string]any{}))
		return
	}
	watcher, err := fsnotify.NewWatcher()
	if err != nil {
		_ = m.queue.Add(events.NewEvent("FILE_MONITOR_FAILED", "FILE", "File monitor failed to start", map[string]any{"error": err.Error()}))
		return
	}

	added := 0
	for _, path := range paths {
		if path == "" {
			continue
		}
		info, statErr := os.Stat(path)
		if statErr != nil || !info.IsDir() {
			_ = m.queue.Add(events.NewEvent("FILE_MONITOR_PATH_MISSING", "FILE", "Monitor path is missing", map[string]any{"path": path}))
			continue
		}
		if err := watcher.Add(path); err != nil {
			_ = m.queue.Add(events.NewEvent("FILE_MONITOR_FAILED", "FILE", "Unable to watch path", map[string]any{"path": path, "error": err.Error()}))
			continue
		}
		added++
	}

	m.mu.Lock()
	m.watcher = watcher
	m.done = make(chan struct{})
	done := m.done
	m.mu.Unlock()

	if added == 0 {
		_ = watcher.Close()
		return
	}

	_ = m.queue.Add(events.NewEvent("FILE_MONITOR_STARTED", "FILE", "File monitoring started", map[string]any{"paths": paths, "activePaths": added}))
	go m.run(watcher, done)
}

func cleanPaths(paths []string) []string {
	var cleaned []string
	for _, path := range paths {
		path = strings.TrimSpace(path)
		if path != "" {
			cleaned = append(cleaned, path)
		}
	}
	return cleaned
}

func (m *Monitor) run(watcher *fsnotify.Watcher, done <-chan struct{}) {
	for {
		select {
		case <-done:
			return
		case err, ok := <-watcher.Errors:
			if ok && err != nil {
				_ = m.queue.Add(events.NewEvent("FILE_MONITOR_FAILED", "FILE", "File monitor error", map[string]any{"error": err.Error()}))
			}
		case event, ok := <-watcher.Events:
			if !ok {
				return
			}
			m.queueFileEvent(event)
		}
	}
}

func (m *Monitor) queueFileEvent(event fsnotify.Event) {
	typeName := ""
	operation := ""
	switch {
	case event.Op&fsnotify.Create == fsnotify.Create:
		typeName, operation = "FILE_CREATED", "CREATE"
	case event.Op&fsnotify.Write == fsnotify.Write:
		typeName, operation = "FILE_MODIFIED", "WRITE"
	case event.Op&fsnotify.Remove == fsnotify.Remove:
		typeName, operation = "FILE_DELETED", "REMOVE"
	case event.Op&fsnotify.Rename == fsnotify.Rename:
		typeName, operation = "FILE_RENAMED", "RENAME"
	default:
		return
	}
	_ = m.queue.Add(events.NewEvent(typeName, "FILE", typeName, map[string]any{"path": event.Name, "fileName": filepath.Base(event.Name), "operation": operation}))
}
