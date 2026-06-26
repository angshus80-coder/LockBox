package clipboardctl

import (
	"sync"
	"time"

	"github.com/atotto/clipboard"
)

var (
	mu      sync.Mutex
	running bool
	stopCh  chan struct{}
)

func ApplyClipboardPolicy(mode string) bool {
	if mode == "BLOCK" {
		return StartClipboardBlocker()
	}
	return StopClipboardBlocker()
}

func StartClipboardBlocker() bool {
	mu.Lock()
	defer mu.Unlock()
	if running {
		return false
	}
	running = true
	stopCh = make(chan struct{})
	go func(ch <-chan struct{}) {
		ticker := time.NewTicker(500 * time.Millisecond)
		defer ticker.Stop()
		for {
			select {
			case <-ch:
				return
			case <-ticker.C:
				_ = clipboard.WriteAll("")
			}
		}
	}(stopCh)
	return true
}

func StopClipboardBlocker() bool {
	mu.Lock()
	defer mu.Unlock()
	if !running {
		return false
	}
	close(stopCh)
	running = false
	return true
}
