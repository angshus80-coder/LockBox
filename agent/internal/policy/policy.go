package policy

import (
	"lockbox-agent/internal/api"
	"lockbox-agent/internal/clipboardctl"
	"lockbox-agent/internal/events"
	"lockbox-agent/internal/filemon"
	"lockbox-agent/internal/usb"
	"lockbox-agent/internal/webblock"
)

type Applier struct {
	queue   *events.Queue
	monitor *filemon.Monitor
}

func NewApplier(queue *events.Queue, monitor *filemon.Monitor) *Applier {
	return &Applier{queue: queue, monitor: monitor}
}

func (a *Applier) ApplyPolicy(p api.PolicyResponse) bool {
	failures := 0
	if p.USB.Mode != "ALLOW" && p.USB.Mode != "BLOCK" {
		failures++
		_ = a.queue.Add(events.NewEvent("POLICY_INVALID", "POLICY", "Invalid USB policy mode", map[string]any{"policyVersion": p.PolicyVersion, "mode": p.USB.Mode}))
	} else if err := usb.ApplyUSBPolicy(p.USB.Mode); err != nil {
		failures++
		_ = a.queue.Add(events.NewEvent("USB_POLICY_FAILED", "USB", "USB policy failed", map[string]any{"mode": p.USB.Mode, "error": err.Error()}))
	} else {
		_ = a.queue.Add(events.NewEvent("USB_POLICY_APPLIED", "USB", "USB policy applied", map[string]any{"mode": p.USB.Mode}))
	}

	if err := webblock.ApplyBlockedWebsites(p.Web.BlockedWebsites); err != nil {
		failures++
		_ = a.queue.Add(events.NewEvent("WEB_POLICY_FAILED", "WEB", "Website policy failed", map[string]any{"error": err.Error()}))
	} else {
		_ = a.queue.Add(events.NewEvent("WEB_POLICY_APPLIED", "WEB", "Website policy applied", map[string]any{"blockedWebsites": p.Web.BlockedWebsites}))
	}

	if p.Clipboard.Mode != "ALLOW" && p.Clipboard.Mode != "BLOCK" {
		failures++
		_ = a.queue.Add(events.NewEvent("CLIPBOARD_POLICY_FAILED", "CLIPBOARD", "Invalid clipboard policy mode", map[string]any{"policyVersion": p.PolicyVersion, "mode": p.Clipboard.Mode}))
	} else if changed := clipboardctl.ApplyClipboardPolicy(p.Clipboard.Mode); changed {
		if p.Clipboard.Mode == "BLOCK" {
			_ = a.queue.Add(events.NewEvent("CLIPBOARD_BLOCK_ENABLED", "CLIPBOARD", "Clipboard block enabled", map[string]any{}))
		} else {
			_ = a.queue.Add(events.NewEvent("CLIPBOARD_BLOCK_DISABLED", "CLIPBOARD", "Clipboard block disabled", map[string]any{}))
		}
	}

	if p.FileMonitoring.Enabled {
		a.monitor.RestartMonitoring(p.FileMonitoring.Paths)
	} else {
		a.monitor.StopMonitoring()
	}

	if failures > 0 {
		_ = a.queue.Add(events.NewEvent("POLICY_APPLY_FAILED", "POLICY", "Policy applied with failures", map[string]any{"policyVersion": p.PolicyVersion, "failures": failures}))
		return false
	}
	_ = a.queue.Add(events.NewEvent("POLICY_APPLIED", "POLICY", "Policy applied successfully", map[string]any{"policyVersion": p.PolicyVersion}))
	return true
}
