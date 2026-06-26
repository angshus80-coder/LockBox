package usb

import (
	"errors"
	"fmt"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

const usbStorPath = `SYSTEM\CurrentControlSet\Services\USBSTOR`

func ApplyUSBPolicy(mode string) error {
	switch mode {
	case "BLOCK":
		return BlockUSB()
	case "ALLOW":
		return AllowUSB()
	default:
		return fmt.Errorf("unsupported USB mode %q", mode)
	}
}

func BlockUSB() error {
	return setStartValue(4)
}

func AllowUSB() error {
	return setStartValue(3)
}

func setStartValue(value uint32) error {
	key, err := registry.OpenKey(registry.LOCAL_MACHINE, usbStorPath, registry.QUERY_VALUE|registry.SET_VALUE)
	if err != nil {
		if isAccessDenied(err) {
			return fmt.Errorf("permission denied: run LockBox Agent as Administrator to change USB storage policy: %w", err)
		}
		return err
	}
	defer key.Close()
	current, _, err := key.GetIntegerValue("Start")
	if err == nil && uint32(current) == value {
		return nil
	}
	return key.SetDWordValue("Start", value)
}

func isAccessDenied(err error) bool {
	return errors.Is(err, windows.ERROR_ACCESS_DENIED)
}
