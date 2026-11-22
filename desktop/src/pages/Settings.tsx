import { useState, useEffect } from "react";
import QRCode from "react-qr-code";
import { commands } from "../bindings";
import { useLogContext } from "../context/LogContext";
import { useAuth } from "../context/AuthContext";
import {
  confirmDeleteAllLogs,
  getAutostartEnabled,
  selectLogDirectory,
  selectJsonExportPath,
  setAutostartEnabled,
  showNativeMessage,
} from "../lib/native";
import {
  Smartphone,
  Power,
  Globe,
  Database,
  Download,
  FolderOpen,
  Trash2,
  AlertTriangle,
  LogOut,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

export default function Settings() {
  const { serverUrl } = useLogContext();
  const { user, logout } = useAuth();
  const [autoStart, setAutoStart] = useState(false);
  const [portInput, setPortInput] = useState<string | null>(null);
  const [logDirectory, setLogDirectory] = useState<string | null>(null);
  const [detectedLogDirectory, setDetectedLogDirectory] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isUpdatingLogDirectory, setIsUpdatingLogDirectory] = useState(false);

  useEffect(() => {
    getAutostartEnabled().then(setAutoStart).catch(console.error);
  }, []);

  const loadLogDirectory = async () => {
    try {
      const result = await commands.getLogDirectory();
      if (result.status === "error") {
        throw new Error(result.error);
      }
      setLogDirectory(result.data.configuredDirectory);
      setDetectedLogDirectory(result.data.detectedDirectory);
    } catch (error) {
      console.error("Failed to load VRChat log directory", error);
    }
  };

  useEffect(() => {
    void loadLogDirectory();
  }, []);

  useEffect(() => {
    if (serverUrl) {
      const match = serverUrl.match(/:(\d+)$/);
      if (match) {
        setPortInput(match[1]);
      }
    }
  }, [serverUrl]);

  const toggleAutoStart = async () => {
    try {
      const enabled = !autoStart;
      await setAutostartEnabled(enabled);
      setAutoStart(enabled);
    } catch {
      await showNativeMessage("Failed to update settings");
    }
  };

  const handleSavePort = async () => {
    const portNum = parseInt(portInput ?? "", 10);

    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      await showNativeMessage("Please enter a valid port number (1-65535)");
      return;
    }

    try {
      const result = await commands.setServerPort(portNum);
      if (result.status === "error") {
        await showNativeMessage(`Failed to save: ${result.error}`);
        return;
      }
      await showNativeMessage("Port settings saved.");
    } catch (e) {
      console.error(e);
      await showNativeMessage(`Failed to save: ${e}`);
    }
  };

  const handleSelectLogDirectory = async () => {
    const directory = await selectLogDirectory();
    if (!directory) return;

    setIsUpdatingLogDirectory(true);
    try {
      const result = await commands.setLogDirectory(directory);
      if (result.status === "error") {
        throw new Error(result.error);
      }
      await loadLogDirectory();
      await showNativeMessage("VRChat log folder saved. Monitoring will switch automatically.");
    } catch (error) {
      console.error("Failed to save VRChat log directory", error);
      await showNativeMessage(`Failed to save VRChat log folder: ${error}`);
    } finally {
      setIsUpdatingLogDirectory(false);
    }
  };

  const handleResetLogDirectory = async () => {
    setIsUpdatingLogDirectory(true);
    try {
      const result = await commands.setLogDirectory(null);
      if (result.status === "error") {
        throw new Error(result.error);
      }
      await loadLogDirectory();
      await showNativeMessage("VRChat log folder reset to automatic detection.");
    } catch (error) {
      console.error("Failed to reset VRChat log directory", error);
      await showNativeMessage(`Failed to reset VRChat log folder: ${error}`);
    } finally {
      setIsUpdatingLogDirectory(false);
    }
  };

  const handleExport = async () => {
    try {
      const filePath = await selectJsonExportPath();

      if (!filePath) return;

      setIsProcessing(true);

      const result = await commands.exportLogs(filePath);

      if (result.status === "error") {
        await showNativeMessage(`Export failed: ${result.error}`);
        return;
      }
      await showNativeMessage(`Export successful!\nSaved ${result.data} records.`);
    } catch (e) {
      console.error(e);
      await showNativeMessage(`Export failed: ${e}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = async () => {
    const confirmed = await confirmDeleteAllLogs();

    if (!confirmed) return;

    setIsProcessing(true);
    try {
      const result = await commands.deleteAllLogs();
      if (result.status === "error") {
        await showNativeMessage(`Failed to clear database: ${result.error}`);
        return;
      }
      await showNativeMessage("Database cleared successfully.");
    } catch (e) {
      console.error(e);
      await showNativeMessage(`Failed to clear database: ${e}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      await showNativeMessage("Logged out successfully.");
    } catch (error) {
      console.error(error);
      await showNativeMessage(`Logout failed: ${error}`);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="vrcp-page-header">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
          <p className="mt-1 text-sm text-muted-foreground">Desktop, connection, and saved data.</p>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 auto-rows-min content-start items-start gap-5 overflow-y-auto bg-background p-8 [scrollbar-gutter:stable] [overscroll-behavior:contain] 2xl:grid-cols-2">
        {/* Mobile Connection */}
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Smartphone className="text-secondary" /> Mobile Connection
          </h3>
          <div className="flex gap-8 items-start">
            <div className="bg-white p-2 rounded-lg shrink-0">
              {serverUrl ? (
                <QRCode value={serverUrl} size={120} />
              ) : (
                <div className="w-[120px] h-[120px] bg-gray-200 animate-pulse rounded" />
              )}
            </div>
            <div>
              <p className="font-medium mb-1">Scan this QR Code</p>
              <p className="mb-4 text-sm text-muted-foreground">
                Connect your mobile app to this PC by scanning the code above.
                Ensure both devices are on the same Wi-Fi.
              </p>
              <code className="block w-fit rounded bg-background px-3 py-1 text-xs font-mono text-muted-foreground">
                {serverUrl || "Fetching IP..."}
              </code>
            </div>
          </div>
        </Card>

        {/* System Settings */}
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Power className="text-primary" /> System
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Auto Start</p>
              <p className="text-sm text-muted-foreground">
                Launch VRCP automatically when PC starts.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={autoStart}
                onChange={toggleAutoStart}
              />
              <div className="h-6 w-11 rounded-full bg-muted peer peer-checked:bg-primary peer-checked:after:translate-x-full peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border after:bg-foreground after:content-[''] after:transition-all"></div>
            </label>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <FolderOpen className="text-primary" /> VRChat Logs
          </h3>
          <div className="flex items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="font-medium">VRChat Log Folder</p>
              <p id="vrchat-log-folder-help" className="mt-1 text-sm text-muted-foreground">
                Select the folder that contains VRChat output_log files. This is useful for
                custom Steam libraries, Proton, and compatibility layers.
              </p>
              <code className="mt-3 block break-all rounded bg-background px-3 py-2 text-xs text-muted-foreground">
                {logDirectory ?? detectedLogDirectory ?? "No log folder detected"}
              </code>
              <p className="mt-2 text-xs text-muted-foreground">
                {logDirectory ? "Using your selected folder." : "Using automatic detection."}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                onClick={() => void handleSelectLogDirectory()}
                disabled={isUpdatingLogDirectory}
                aria-describedby="vrchat-log-folder-help"
                variant="primary"
              >
                Choose folder
              </Button>
              {logDirectory && (
                <Button
                  onClick={() => void handleResetLogDirectory()}
                  disabled={isUpdatingLogDirectory}
                  variant="outline"
                >
                  Reset
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Network Settings (Port) */}
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Globe className="text-primary" /> Network
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Server Port</p>
              <p className="text-sm text-muted-foreground">
                Change the listening port for mobile connection. <br />
                <span className="text-xs text-yellow-200">
                  Note: App restarts automatically to apply change.
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={portInput ?? ""}
                onChange={(e) => setPortInput(e.target.value)}
                className="vrcp-input w-24 text-center font-mono"
                // placeholder="8727"
              />
              <Button
                onClick={handleSavePort}
                variant="primary"
              >
                Save
              </Button>
            </div>
          </div>
        </Card>

        {/* Data Management Section */}
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Database className="text-yellow-200" /> Data Management
          </h3>

          <div className="space-y-6">
            {/* Export */}
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <p className="font-medium flex items-center gap-2">
                  <Download size={18} className="text-primary" /> Export Data
                </p>
                <p className="text-sm text-muted-foreground">
                  Save all logs to a JSON file for backup.
                </p>
              </div>
              <Button
                onClick={handleExport}
                disabled={isProcessing}
                variant="outline"
              >
                {isProcessing ? "Processing..." : "Export JSON"}
              </Button>
            </div>

            {/* Clear */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium flex items-center gap-2 text-red-400">
                  <Trash2 size={18} /> Clear Database
                </p>
                <p className="text-sm text-muted-foreground">
                  Permanently delete all logs from the database.
                </p>
              </div>
              <Button
                onClick={handleClear}
                disabled={isProcessing}
                variant="destructive"
              >
                <AlertTriangle size={16} />
                Delete All
              </Button>
            </div>
          </div>
        </Card>

        {user && (
          <Card className="p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <LogOut className="text-destructive" /> Account
            </h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{user.displayName}</p>
                <p className="text-sm text-muted-foreground">
                  Remove the saved VRChat session from this device.
                </p>
              </div>
              <Button
                onClick={handleLogout}
                disabled={isLoggingOut}
                icon={<LogOut size={16} />}
                variant="destructive"
              >
                {isLoggingOut ? "Logging out..." : "Log out"}
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
