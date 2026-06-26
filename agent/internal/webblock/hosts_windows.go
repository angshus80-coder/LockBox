package webblock

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"strings"

	"golang.org/x/sys/windows"
)

const (
	hostsPath = `C:\Windows\System32\drivers\etc\hosts`
	startMark = "# LOCKBOX_START"
	endMark   = "# LOCKBOX_END"
)

func ApplyBlockedWebsites(domains []string) error {
	contentBytes, err := os.ReadFile(hostsPath)
	if err != nil {
		if isAccessDenied(err) {
			return fmt.Errorf("permission denied: run LockBox Agent as Administrator to update the Windows hosts file: %w", err)
		}
		return err
	}
	content := RemoveOldLockBoxSection(string(contentBytes))
	section := BuildHostsSection(domains)
	next := strings.TrimRight(content, "\r\n")
	if section != "" {
		next += "\r\n\r\n" + section
	}
	next += "\r\n"
	if err := os.WriteFile(hostsPath, []byte(next), 0644); err != nil {
		if isAccessDenied(err) {
			return fmt.Errorf("permission denied: run LockBox Agent as Administrator to update the Windows hosts file: %w", err)
		}
		return err
	}
	return FlushDNS()
}

func BuildHostsSection(domains []string) string {
	seen := map[string]bool{}
	var lines []string
	lines = append(lines, startMark)
	for _, domain := range domains {
		domain = strings.ToLower(strings.TrimSpace(domain))
		domain = strings.TrimPrefix(domain, "http://")
		domain = strings.TrimPrefix(domain, "https://")
		domain = strings.Split(domain, "/")[0]
		if domain == "" {
			continue
		}
		addDomain(&lines, seen, domain)
		if !strings.HasPrefix(domain, "www.") {
			addDomain(&lines, seen, "www."+domain)
		}
	}
	lines = append(lines, endMark)
	if len(lines) == 2 {
		return ""
	}
	return strings.Join(lines, "\r\n")
}

func addDomain(lines *[]string, seen map[string]bool, domain string) {
	if strings.HasPrefix(domain, "www.www.") || seen[domain] {
		return
	}
	seen[domain] = true
	*lines = append(*lines, "127.0.0.1 "+domain)
}

func RemoveOldLockBoxSection(content string) string {
	start := strings.Index(content, startMark)
	end := strings.Index(content, endMark)
	if start == -1 || end == -1 || end < start {
		return content
	}
	end += len(endMark)
	return strings.TrimRight(content[:start]+content[end:], "\r\n")
}

func FlushDNS() error {
	return exec.Command("ipconfig", "/flushdns").Run()
}

func isAccessDenied(err error) bool {
	return errors.Is(err, windows.ERROR_ACCESS_DENIED) || os.IsPermission(err)
}
