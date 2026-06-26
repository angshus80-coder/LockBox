package main

import (
	"fmt"
	"log"
	"os"
	"strconv"
	"strings"
	"time"

	"lockbox-agent/internal/api"
	"lockbox-agent/internal/config"
	"lockbox-agent/internal/events"
	"lockbox-agent/internal/filemon"
	"lockbox-agent/internal/heartbeat"
	"lockbox-agent/internal/policy"
	"lockbox-agent/internal/system"
)

func main() {
	cfg, err := config.Load("config.json")
	if err != nil {
		log.Fatalf("Unable to load config.json: %v", err)
	}

	fmt.Println("LockBox Agent is running. This device is managed by your organization.")

	queue := events.New("events.jsonl")
	_ = queue.Add(events.NewEvent("AGENT_STARTED", "SYSTEM", "LockBox Agent started", map[string]any{"agentVersion": cfg.AgentVersion}))
	client := api.New(cfg)
	monitor := filemon.New(queue)
	applier := policy.NewApplier(queue, monitor)

	if !system.IsRunningAsAdmin() {
		fmt.Println("Warning: LockBox Agent is not running as Administrator. USB control and website blocking may fail.")
		_ = queue.Add(events.NewEvent("AGENT_PERMISSION_WARNING", "SYSTEM", "Agent is not running as Administrator", map[string]any{}))
	}

	lastPolicyVersion := loadLastPolicyVersion("last-policy-version.txt")
	runOnce(client, cfg, queue, applier, &lastPolicyVersion)

	ticker := time.NewTicker(time.Duration(cfg.PollIntervalSeconds) * time.Second)
	defer ticker.Stop()
	for range ticker.C {
		runOnce(client, cfg, queue, applier, &lastPolicyVersion)
	}
}

func runOnce(client *api.Client, cfg config.Config, queue *events.Queue, applier *policy.Applier, lastPolicyVersion *int) {
	if err := client.SendHeartbeat(heartbeat.Build(cfg)); err != nil {
		log.Printf("Heartbeat failed: %v", err)
		_ = queue.Add(events.NewEvent("AGENT_HEARTBEAT_FAILED", "SYSTEM", "Heartbeat failed", map[string]any{"error": err.Error()}))
	} else {
		log.Println("Heartbeat sent.")
	}

	p, err := client.FetchPolicy()
	if err != nil {
		log.Printf("Policy fetch failed: %v", err)
		_ = queue.Add(events.NewEvent("AGENT_POLICY_FETCH_FAILED", "SYSTEM", "Policy fetch failed", map[string]any{"error": err.Error()}))
	} else if p.PolicyVersion != *lastPolicyVersion {
		log.Printf("Applying policy version %d.", p.PolicyVersion)
		if applier.ApplyPolicy(p) {
			*lastPolicyVersion = p.PolicyVersion
			saveLastPolicyVersion("last-policy-version.txt", p.PolicyVersion)
		}
	}

	if err := queue.Flush(client); err != nil {
		log.Printf("Event flush failed: %v", err)
		_ = queue.Add(events.NewEvent("AGENT_EVENT_FLUSH_FAILED", "SYSTEM", "Event flush failed", map[string]any{"error": err.Error()}))
	}
}

func loadLastPolicyVersion(path string) int {
	data, err := os.ReadFile(path)
	if err != nil {
		return 0
	}
	version, err := strconv.Atoi(strings.TrimSpace(string(data)))
	if err != nil {
		return 0
	}
	return version
}

func saveLastPolicyVersion(path string, version int) {
	_ = os.WriteFile(path, []byte(strconv.Itoa(version)), 0600)
}
