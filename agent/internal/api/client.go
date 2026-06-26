package api

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"lockbox-agent/internal/config"
	"lockbox-agent/internal/events"
)

type Client struct {
	cfg  config.Config
	http *http.Client
}

type PolicyResponse struct {
	DeviceID      string `json:"deviceId"`
	PolicyVersion int    `json:"policyVersion"`
	USB           struct {
		Mode string `json:"mode"`
	} `json:"usb"`
	Web struct {
		BlockedWebsites []string `json:"blockedWebsites"`
		AllowedWebsites []string `json:"allowedWebsites"`
	} `json:"web"`
	Clipboard struct {
		Mode string `json:"mode"`
	} `json:"clipboard"`
	FileMonitoring struct {
		Enabled bool     `json:"enabled"`
		Paths   []string `json:"paths"`
	} `json:"fileMonitoring"`
}

type HeartbeatRequest struct {
	Hostname     string `json:"hostname"`
	OSName       string `json:"osName"`
	OSVersion    string `json:"osVersion"`
	AgentVersion string `json:"agentVersion"`
}

func New(cfg config.Config) *Client {
	return &Client{
		cfg:  cfg,
		http: &http.Client{Timeout: 15 * time.Second},
	}
}

func (c *Client) FetchPolicy() (PolicyResponse, error) {
	var policy PolicyResponse
	err := c.do("GET", "/api/agent/policy", nil, &policy)
	return policy, err
}

func (c *Client) SendHeartbeat(req HeartbeatRequest) error {
	return c.do("POST", "/api/agent/heartbeat", req, nil)
}

func (c *Client) SendEvents(items []events.Event) error {
	if len(items) == 0 {
		return nil
	}
	return c.do("POST", "/api/agent/events", map[string]any{"events": items}, nil)
}

func (c *Client) do(method, path string, body any, out any) error {
	var reader *bytes.Reader
	if body != nil {
		data, err := json.Marshal(body)
		if err != nil {
			return err
		}
		reader = bytes.NewReader(data)
	} else {
		reader = bytes.NewReader(nil)
	}

	req, err := http.NewRequest(method, strings.TrimRight(c.cfg.APIBaseURL, "/")+path, reader)
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Device-Id", c.cfg.DeviceID)
	req.Header.Set("X-Agent-Key", c.cfg.AgentKey)

	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("server returned %s", resp.Status)
	}
	if out != nil {
		return json.NewDecoder(resp.Body).Decode(out)
	}
	return nil
}
