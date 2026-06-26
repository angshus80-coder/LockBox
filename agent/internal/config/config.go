package config

import (
	"encoding/json"
	"os"
)

type Config struct {
	DeviceID            string `json:"deviceId"`
	AgentKey            string `json:"agentKey"`
	APIBaseURL          string `json:"apiBaseUrl"`
	PollIntervalSeconds int    `json:"pollIntervalSeconds"`
	AgentVersion        string `json:"agentVersion"`
}

func Load(path string) (Config, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return Config{}, err
	}
	var cfg Config
	if err := json.Unmarshal(data, &cfg); err != nil {
		return Config{}, err
	}
	if cfg.PollIntervalSeconds <= 0 {
		cfg.PollIntervalSeconds = 30
	}
	if cfg.AgentVersion == "" {
		cfg.AgentVersion = "0.1.0"
	}
	return cfg, nil
}
