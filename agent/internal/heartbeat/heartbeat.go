package heartbeat

import (
	"os"
	"runtime"

	"lockbox-agent/internal/api"
	"lockbox-agent/internal/config"
)

func Build(cfg config.Config) api.HeartbeatRequest {
	hostname, _ := os.Hostname()
	return api.HeartbeatRequest{
		Hostname:     hostname,
		OSName:       "Windows",
		OSVersion:    runtime.GOOS,
		AgentVersion: cfg.AgentVersion,
	}
}
