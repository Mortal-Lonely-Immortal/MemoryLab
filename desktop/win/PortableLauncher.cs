using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace MemoryLabPortable
{
    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            string log = Path.Combine(Path.GetDirectoryName(Application.ExecutablePath) ?? ".", "portable.log");
            try
            {
                File.AppendAllText(log, "[" + DateTime.Now.ToString("HH:mm:ss") + "] Main enter" + Environment.NewLine);
                Application.ThreadException += delegate(object sender, System.Threading.ThreadExceptionEventArgs e)
                {
                    try { File.AppendAllText(log, "ThreadException: " + e.Exception + Environment.NewLine); } catch { }
                };
                AppDomain.CurrentDomain.UnhandledException += delegate(object sender, UnhandledExceptionEventArgs e)
                {
                    try { File.AppendAllText(log, "Unhandled: " + e.ExceptionObject + Environment.NewLine); } catch { }
                };
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                string[] args = Environment.GetCommandLineArgs();
                try { File.AppendAllText(Path.Combine(Path.GetDirectoryName(Application.ExecutablePath) ?? ".", "portable.log"), "[" + DateTime.Now.ToString("HH:mm:ss") + "] args=" + string.Join(" ", args) + Environment.NewLine); } catch { }
                int updateArg = Array.IndexOf(args, "--update");
                if (updateArg >= 0 && updateArg + 1 < args.Length)
                {
                    PortableForm form = new PortableForm();
                    form.RunHeadlessUpdate(args[updateArg + 1]);
                    form.Dispose();
                    return;
                }
                Application.Run(new PortableForm());
                File.AppendAllText(log, "[" + DateTime.Now.ToString("HH:mm:ss") + "] Main exit" + Environment.NewLine);
            }
            catch (Exception ex)
            {
                try { File.AppendAllText(log, "Main catch: " + ex + Environment.NewLine); } catch { }
            }
        }
    }

    internal sealed class PortableForm : Form
    {
        private const string Url = "http://127.0.0.1:18082/";
        private const string BackendHealth = "http://127.0.0.1:18081/api/v1/settings";
        private const string DocsHealth = "http://127.0.0.1:15002/api/health";
        private const string DeepTutorHealth = "http://127.0.0.1:3782/";

        private readonly string baseDir;
        private readonly Label status;
        private readonly Label detail;
        private readonly Button open;
        private readonly Button stop;
        private readonly Button update;
        private readonly ProgressBar progress;
        private readonly bool noUi;
        private readonly string autoUpdatePackage;
        private readonly bool assumeYes;

        private Process backend;
        private Process h2;
        private Process docs;
        private Process nginx;
        private Process deepTutor;
        private bool ownBackend;
        private bool ownH2;
        private bool ownDocs;
        private bool ownNginx;
        private bool ownDeepTutor;
        private bool closing;
        private bool updating;

        public PortableForm()
        {
            baseDir = Path.GetDirectoryName(Application.ExecutablePath) ?? ".";
            noUi = Array.IndexOf(Environment.GetCommandLineArgs(), "--no-ui") >= 0;
            string[] launchArgs = Environment.GetCommandLineArgs();
            assumeYes = Array.IndexOf(launchArgs, "--yes") >= 0;
            for (int i = 0; i + 1 < launchArgs.Length; i++)
            {
                if (launchArgs[i] == "--update") autoUpdatePackage = launchArgs[i + 1];
            }
            Text = "Memory Lab";
            ClientSize = new Size(540, 300);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(12, 12, 12);
            ForeColor = Color.White;
            Font = new Font("Microsoft YaHei UI", 9f);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            Label title = new Label();
            title.Text = "MEMORY LAB";
            title.Font = new Font("Arial Black", 22f, FontStyle.Bold);
            title.ForeColor = Color.FromArgb(230, 0, 18);
            title.AutoSize = true;
            title.Location = new Point(28, 22);
            Controls.Add(title);

            Label sub = new Label();
            sub.Text = "PORTABLE 便携版";
            sub.Font = new Font("Microsoft YaHei UI", 9f, FontStyle.Bold);
            sub.ForeColor = Color.FromArgb(247, 244, 238);
            sub.AutoSize = true;
            sub.Location = new Point(32, 64);
            Controls.Add(sub);

            status = new Label();
            status.Text = "正在启动本地服务…";
            status.ForeColor = Color.FromArgb(210, 210, 210);
            status.AutoSize = false;
            status.Location = new Point(32, 104);
            status.Size = new Size(475, 24);
            Controls.Add(status);

            detail = new Label();
            detail.Text = "首次启动会创建本地数据库";
            detail.ForeColor = Color.FromArgb(130, 130, 130);
            detail.AutoSize = false;
            detail.Location = new Point(32, 130);
            detail.Size = new Size(475, 22);
            Controls.Add(detail);

            progress = new ProgressBar();
            progress.Style = ProgressBarStyle.Marquee;
            progress.MarqueeAnimationSpeed = 30;
            progress.Location = new Point(32, 158);
            progress.Size = new Size(475, 4);
            Controls.Add(progress);

            open = new Button();
            open.Text = "OPEN 打开";
            open.Location = new Point(32, 186);
            open.Size = new Size(150, 38);
            open.FlatStyle = FlatStyle.Flat;
            open.FlatAppearance.BorderColor = Color.FromArgb(230, 0, 18);
            open.BackColor = Color.FromArgb(230, 0, 18);
            open.ForeColor = Color.White;
            open.Font = new Font("Microsoft YaHei UI", 9f, FontStyle.Bold);
            open.Click += delegate { OpenApp(); };
            open.Enabled = false;
            Controls.Add(open);

            stop = new Button();
            stop.Text = "STOP 停止并退出";
            stop.Location = new Point(196, 186);
            stop.Size = new Size(180, 38);
            stop.FlatStyle = FlatStyle.Flat;
            stop.FlatAppearance.BorderColor = Color.FromArgb(80, 80, 80);
            stop.BackColor = Color.FromArgb(30, 30, 30);
            stop.ForeColor = Color.FromArgb(220, 220, 220);
            stop.Click += delegate { Close(); };
            Controls.Add(stop);

            update = new Button();
            update.Text = "UPDATE 导入更新包（可拖拽）";
            update.Location = new Point(32, 232);
            update.Size = new Size(344, 36);
            update.FlatStyle = FlatStyle.Flat;
            update.FlatAppearance.BorderColor = Color.FromArgb(70, 120, 170);
            update.BackColor = Color.FromArgb(24, 24, 24);
            update.ForeColor = Color.FromArgb(210, 225, 240);
            update.Font = new Font("Microsoft YaHei UI", 9f, FontStyle.Bold);
            update.Click += async delegate { await PickAndUpdateAsync(); };
            Controls.Add(update);
            EnableDrop(this);

            Label hint = new Label();
            hint.Text = "拖 .zip 到窗口任意位置";
            hint.ForeColor = Color.FromArgb(110, 110, 110);
            hint.AutoSize = true;
            hint.Location = new Point(394, 242);
            Controls.Add(hint);

            Shown += async delegate
            {
                if (!string.IsNullOrEmpty(autoUpdatePackage))
                {
                    await UpdateFromPackageAsync(autoUpdatePackage);
                }
                else
                {
                    await StartAllAsync();
                }
            };
            FormClosing += OnFormClosing;
        }

        private void OnFormClosing(object sender, FormClosingEventArgs e)
        {
            if (closing) return;
            if (e.CloseReason == CloseReason.UserClosing)
            {
                DialogResult answer = MessageBox.Show(
                    "确定退出 MemoryLab？正在运行的服务会按顺序停止，H2 最后关闭。",
                    "MemoryLab",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Question,
                    MessageBoxDefaultButton.Button2);
                if (answer != DialogResult.Yes)
                {
                    e.Cancel = true;
                    return;
                }
            }
            Log("closing");
            closing = true;
            StopAll();
        }

        private void Log(string message)
        {
            try { File.AppendAllText(Path.Combine(baseDir, "portable.log"), "[" + DateTime.Now.ToString("HH:mm:ss") + "] " + message + Environment.NewLine); } catch { }
        }

        private void SetStatus(string text, string sub)
        {
            if (InvokeRequired)
            {
                BeginInvoke(new Action<string, string>(SetStatus), text, sub);
                return;
            }
            status.Text = text;
            if (sub != null) detail.Text = sub;
        }

        private async Task StartAllAsync()
        {
            try
            {
                Log("StartAllAsync base=" + baseDir + " noUi=" + noUi);
                string missing = MissingFiles();
                if (missing != null)
                {
                    Log("missing " + missing);
                    SetStatus("便携版文件不完整", missing);
                    return;
                }

                Directory.CreateDirectory(Path.Combine(baseDir, "data"));
                Directory.CreateDirectory(Path.Combine(baseDir, "data", "db"));
                Directory.CreateDirectory(Path.Combine(baseDir, "data", "tmp"));
                Directory.CreateDirectory(Path.Combine(baseDir, "data", "docs"));
                Directory.CreateDirectory(Path.Combine(baseDir, "data", "docs", "uploads"));

                await Task.Run(new Action(StartAll));

                Log("all services up");
                SetStatus("服务已就绪", "本地数据库已连接");
                progress.Style = ProgressBarStyle.Continuous;
                progress.Value = 100;
                open.Enabled = true;
                if (!noUi)
                {
                    OpenApp();
                    WindowState = FormWindowState.Minimized;
                }
            }
            catch (Exception ex)
            {
                Log("start failed: " + ex);
                StopAll();
                SetStatus("启动失败", ex.Message);
                progress.Style = ProgressBarStyle.Continuous;
                progress.Value = 0;
            }
        }

        private string MissingFiles()
        {
            string[] files =
            {
                Path.Combine(baseDir, "runtime", "bin", "java.exe"),
                Path.Combine(baseDir, "runtime", "h2.jar"),
                Path.Combine(baseDir, "backend", "memory-app.jar"),
                Path.Combine(baseDir, "docs-next", "MemoryLabDocs.exe"),
                Path.Combine(baseDir, "nginx", "nginx.exe"),
                Path.Combine(baseDir, "app", "index.html")
            };
            foreach (string f in files)
            {
                if (!File.Exists(f)) return "缺少 " + f;
            }
            return null;
        }

        private void StartAll()
        {
            Log("StartAll begin");
            SetStatus("并行启动本地服务…", "后端 / 文档 / 网页同时启动");

            bool needBackend = !Up(BackendHealth);
            bool needDocs = !Up(DocsHealth);
            bool needNginx = !Up(Url);
            string deepTutorDir = Path.Combine(baseDir, "deep-tutor");
            string deepTutorExe = Path.Combine(deepTutorDir, ".venv", "Scripts", "deeptutor.exe");
            bool needDeepTutor = !Up(DeepTutorHealth) && File.Exists(deepTutorExe);
            string dbUrl = "jdbc:h2:tcp://127.0.0.1:19092/memory;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE;DB_CLOSE_ON_EXIT=FALSE";

            // H2 embedded can fall back to a read-only file after an unclean
            // JVM exit.  Keep a small local TCP server as the single writer so
            // card imports and reviews stay writable.
            if (needBackend)
            {
                if (!PortOpen(19092))
                {
                    StartProcess("powershell.exe",
                        "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \"" +
                        Path.Combine(baseDir, "start-h2.ps1") + "\"",
                        baseDir,
                        null);
                    WaitPort(19092, 20000);
                    Thread.Sleep(2000);
                }
                backend = StartProcess(Path.Combine(baseDir, "runtime", "bin", "java.exe"),
                    "-Xms128m -Xmx512m -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -Djava.io.tmpdir=\"" + Path.Combine(baseDir, "data", "tmp") +
                    "\" -jar \"" + Path.Combine(baseDir, "backend", "memory-app.jar") +
                    "\" --spring.profiles.active=portable --server.port=18081 --spring.datasource.url=" + dbUrl,
                    baseDir,
                    new string[,] {
                        { "MEMORYLAB_DATA", Path.Combine(baseDir, "data", "db") }
                    });
                ownBackend = true;
            }

            if (needDocs)
            {
                docs = StartProcess(Path.Combine(baseDir, "docs-next", "MemoryLabDocs.exe"),
                    "",
                    Path.Combine(baseDir, "docs-next"),
                    new string[,]
                    {
                        { "DOCS_DATA_DIR", Path.Combine(baseDir, "data", "docs") },
                        { "DOCS_UPLOAD_FOLDER", Path.Combine(baseDir, "data", "docs", "uploads") },
                        { "MEMORY_API_URL", "http://127.0.0.1:18081/api/v1" },
                        { "DOCS_PORT", "15002" },
                        { "UMI_OCR_DIR", Path.Combine(baseDir, "docs", "umi-ocr") }
                    });
                ownDocs = true;
            }

            if (needNginx)
            {
                string nginxDir = Path.Combine(baseDir, "nginx");
                nginx = StartProcess(Path.Combine(nginxDir, "nginx.exe"),
                    "-p . -c conf/nginx.conf",
                    nginxDir,
                    null);
                ownNginx = true;
            }

            if (needDeepTutor)
            {
                string nodeDir = Path.Combine(deepTutorDir, "node");
                string path = Environment.GetEnvironmentVariable("PATH") ?? "";
                if (Directory.Exists(nodeDir)) path = nodeDir + ";" + path;
                string deepTutorScript = Path.Combine(deepTutorDir, "start-deeptutor.cmd");
                deepTutor = StartProcess("cmd.exe",
                    "/c \"" + deepTutorScript + "\"",
                    deepTutorDir,
                    new string[,] { { "DEEPTUTOR_HOME", Path.Combine(baseDir, "data", "deeptutor") }, { "PATH", path } });
                ownDeepTutor = true;
            }

            if (needBackend && !WaitFor(BackendHealth, 120000)) throw new Exception("后端没有在 120 秒内启动，请查看 data\\db 读写权限。");
            if (needDocs && !WaitFor(DocsHealth, 90000)) throw new Exception("文档服务没有在 90 秒内启动。");
            if (needNginx && !WaitFor(Url, 30000)) throw new Exception("网页服务没有在 30 秒内启动。");
            if (needDeepTutor && !WaitFor(DeepTutorHealth, 90000)) Log("DeepTutor not ready; tab will retry");
        }


        internal void RunHeadlessUpdate(string packagePath)
        {
            try { File.AppendAllText(Path.Combine(baseDir, "portable.log"), "[" + DateTime.Now.ToString("HH:mm:ss") + "] headless update " + packagePath + Environment.NewLine); } catch { }
            SynchronizationContext previous = SynchronizationContext.Current;
            SynchronizationContext.SetSynchronizationContext(null);
            try
            {
                UpdateFromPackageAsync(packagePath).GetAwaiter().GetResult();
            }
            finally
            {
                SynchronizationContext.SetSynchronizationContext(previous);
            }
            try { File.AppendAllText(Path.Combine(baseDir, "portable.log"), "[" + DateTime.Now.ToString("HH:mm:ss") + "] headless done" + Environment.NewLine); } catch { }
        }

        private void EnableDrop(Control control)
        {
            control.AllowDrop = true;
            control.DragEnter += OnPackageDragEnter;
            control.DragOver += OnPackageDragEnter;
            control.DragDrop += OnPackageDragDrop;
            foreach (Control child in control.Controls) EnableDrop(child);
        }

        private static void OnPackageDragEnter(object sender, DragEventArgs e)
        {
            if (e.Data != null && e.Data.GetDataPresent(DataFormats.FileDrop))
                e.Effect = DragDropEffects.Copy;
            else
                e.Effect = DragDropEffects.None;
        }

        private async void OnPackageDragDrop(object sender, DragEventArgs e)
        {
            if (updating) return;
            if (e.Data == null || !e.Data.GetDataPresent(DataFormats.FileDrop)) return;
            string[] files = (string[])e.Data.GetData(DataFormats.FileDrop);
            if (files == null || files.Length == 0) return;
            await UpdateFromPackageAsync(files[0]);
        }

        private async Task PickAndUpdateAsync()
        {
            using (OpenFileDialog dialog = new OpenFileDialog())
            {
                dialog.Title = "选择 Memory Lab 更新包";
                dialog.Filter = "Memory Lab 更新包 (*.zip)|*.zip|所有文件 (*.*)|*.*";
                if (dialog.ShowDialog(this) != DialogResult.OK) return;
                await UpdateFromPackageAsync(dialog.FileName);
            }
        }

        private async Task UpdateFromPackageAsync(string packagePath)
        {
            if (string.IsNullOrWhiteSpace(packagePath) || !File.Exists(packagePath))
            {
                MessageBox.Show(this, "找不到更新包：" + packagePath, "Memory Lab 更新", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            if (!packagePath.EndsWith(".zip", StringComparison.OrdinalIgnoreCase))
            {
                MessageBox.Show(this, "更新包必须是 .zip 文件。", "Memory Lab 更新", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            if (updating) return;
            updating = true;
            update.Enabled = false;
            string work = Path.Combine(baseDir, "data", "updates", "staging-" + DateTime.Now.ToString("yyyyMMdd-HHmmss"));
            try
            {
                SetStatus("正在校验更新包…", Path.GetFileName(packagePath));
                Log("update extract start " + packagePath);
                await Task.Run(new Action(delegate { ExtractPackage(packagePath, work); }));
                Log("update extract done");
                string root = FindPackageRoot(work);
                string version = ReadVersion(root);
                RequireFile(root, "app/index.html");
                RequireFile(root, "backend/memory-app.jar");
                RequireFile(root, "VERSION.txt");
                Log("update package root=" + root + " version=" + version);

                if (!assumeYes)
                {
                    DialogResult answer = MessageBox.Show(this,
                        "准备更新到：" + version + "\n\n" +
                        "会停止本地服务、备份将被覆盖的程序文件，然后替换 app/backend 等目录。\n" +
                        "你的 data 目录（卡片、知识库、历史）不会被覆盖或删除。\n\n继续吗？",
                        "Memory Lab 更新", MessageBoxButtons.YesNo, MessageBoxIcon.Question);
                    if (answer != DialogResult.Yes)
                    {
                        SetStatus("已取消更新", null);
                        return;
                    }
                }

                SetStatus("正在停止本地服务…", "更新期间不要关闭窗口");
                Log("update stop services");
                StopAll();
                Log("update stopped");

                string backup = Path.Combine(baseDir, "data", "updates", "backup-" + DateTime.Now.ToString("yyyyMMdd-HHmmss"));
                SetStatus("正在备份并替换程序文件…", "data 目录保持不变");
                Log("update backup to " + backup);
                await Task.Run(new Action(delegate
                {
                    CopyTree(root, baseDir, backup);
                    CopyTree(root, baseDir, null);
                }));
                Log("update copy done");

                SetStatus("更新完成，正在重启服务…", "版本 " + version);
                await StartAllAsync();
                if (!assumeYes)
                {
                    MessageBox.Show(this,
                        "更新完成：" + version + "\n\n" +
                        "旧程序文件备份在：\n" + backup + "\n\n" +
                        "如果新版无法启动，可把备份目录中的文件复制回程序目录。",
                        "Memory Lab 更新", MessageBoxButtons.OK, MessageBoxIcon.Information);
                }
            }
            catch (Exception ex)
            {
                Log("update failed: " + ex);
                SetStatus("更新失败", ex.Message);
                if (!assumeYes)
                {
                    MessageBox.Show(this, "更新失败：\n" + ex.Message + "\n\n将尝试重新启动旧版服务。", "Memory Lab 更新", MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
                try { StartAllAsync().Wait(1000); } catch { }
            }
            finally
            {
                try { if (Directory.Exists(work)) Directory.Delete(work, true); } catch { }
                update.Enabled = true;
                updating = false;
            }
        }

        private static void ExtractPackage(string packagePath, string work)
        {
            Directory.CreateDirectory(work);
            string rootFull = Path.GetFullPath(work).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            using (ZipArchive zip = ZipFile.OpenRead(packagePath))
            {
                foreach (ZipArchiveEntry entry in zip.Entries)
                {
                    if (string.IsNullOrEmpty(entry.Name)) continue;
                    string dest = Path.GetFullPath(Path.Combine(work, entry.FullName));
                    if (!dest.StartsWith(rootFull, StringComparison.OrdinalIgnoreCase))
                    {
                        throw new InvalidDataException("更新包包含非法路径：" + entry.FullName);
                    }
                    Directory.CreateDirectory(Path.GetDirectoryName(dest));
                    entry.ExtractToFile(dest, true);
                }
            }
        }

        private static string FindPackageRoot(string work)
        {
            string[] versions = Directory.GetFiles(work, "VERSION.txt", SearchOption.AllDirectories);
            foreach (string version in versions)
            {
                string root = Path.GetDirectoryName(version);
                if (File.Exists(Path.Combine(root, "app", "index.html")) &&
                    File.Exists(Path.Combine(root, "backend", "memory-app.jar")))
                {
                    return root;
                }
            }
            throw new InvalidDataException("不是有效的 Memory Lab 更新包：缺少 VERSION.txt、app/index.html 或 backend/memory-app.jar。");
        }

        private static string ReadVersion(string root)
        {
            try
            {
                string[] lines = File.ReadAllLines(Path.Combine(root, "VERSION.txt"));
                foreach (string line in lines)
                {
                    if (!string.IsNullOrWhiteSpace(line)) return line.Trim();
                }
            }
            catch { }
            return "未知版本";
        }

        private static void RequireFile(string root, string relative)
        {
            if (!File.Exists(Path.Combine(root, relative)))
            {
                throw new InvalidDataException("更新包缺少：" + relative);
            }
        }

        private static void CopyTree(string source, string target, string backup)
        {
            string sourceFull = Path.GetFullPath(source).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            foreach (string file in Directory.GetFiles(source, "*", SearchOption.AllDirectories))
            {
                string relative = file.Substring(sourceFull.Length);
                if (relative.Equals("portable.log", StringComparison.OrdinalIgnoreCase)) continue;
                if (relative.Equals("MemoryLab.exe", StringComparison.OrdinalIgnoreCase)) continue;
                if (relative.StartsWith("data" + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) continue;
                if (relative.EndsWith(".lnk", StringComparison.OrdinalIgnoreCase)) continue;
                if (relative.StartsWith("更新说明", StringComparison.OrdinalIgnoreCase)) continue;

                string dest = Path.Combine(target, relative);
                if (backup != null)
                {
                    if (File.Exists(dest))
                    {
                        string backupFile = Path.Combine(backup, relative);
                        Directory.CreateDirectory(Path.GetDirectoryName(backupFile));
                        File.Copy(dest, backupFile, true);
                    }
                }
                else
                {
                    Directory.CreateDirectory(Path.GetDirectoryName(dest));
                    File.Copy(file, dest, true);
                }
            }
        }

        private Process StartProcess(string file, string args, string workDir, string[,] env)
        {
            ProcessStartInfo info = new ProcessStartInfo();
            info.FileName = file;
            info.Arguments = args;
            info.WorkingDirectory = workDir;
            info.UseShellExecute = false;
            info.CreateNoWindow = true;
            if (env != null)
            {
                for (int i = 0; i < env.GetLength(0); i++)
                {
                    info.EnvironmentVariables[env[i, 0]] = env[i, 1];
                }
            }
            Process p = Process.Start(info);
            if (p == null) throw new Exception("无法启动 " + file);
            return p;
        }

        private static bool WaitFor(string url, int timeoutMs)
        {
            Stopwatch sw = Stopwatch.StartNew();
            while (sw.ElapsedMilliseconds < timeoutMs)
            {
                if (Up(url)) return true;
                Thread.Sleep(700);
            }
            return false;
        }

        private static int PortPid(int port)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo("netstat.exe", "-ano");
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                using (Process p = Process.Start(psi))
                {
                    string text = p.StandardOutput.ReadToEnd();
                    p.WaitForExit(3000);
                    foreach (string raw in text.Split('\n'))
                    {
                        string line = raw.Trim();
                        if (!line.Contains("LISTENING")) continue;
                        if (!line.Contains(":" + port + " ")) continue;
                        string[] parts = line.Split(new char[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
                        int pid;
                        if (parts.Length >= 5 && int.TryParse(parts[parts.Length - 1], out pid)) return pid;
                    }
                }
            }
            catch { }
            return 0;
        }

        private static void KillPort(int port)
        {
            int pid = PortPid(port);
            if (pid <= 0 || pid == Process.GetCurrentProcess().Id) return;
            try
            {
                using (Process p = Process.GetProcessById(pid))
                {
                    if (!p.HasExited)
                    {
                        p.Kill();
                        p.WaitForExit(3000);
                    }
                }
            }
            catch { }
        }

        private static bool PortOpen(int port)
        {
            try
            {
                using (TcpClient client = new TcpClient())
                {
                    IAsyncResult ar = client.BeginConnect("127.0.0.1", port, null, null);
                    if (!ar.AsyncWaitHandle.WaitOne(400)) return false;
                    client.EndConnect(ar);
                    return true;
                }
            }
            catch { return false; }
        }

        private static bool WaitPort(int port, int timeoutMs)
        {
            Stopwatch sw = Stopwatch.StartNew();
            while (sw.ElapsedMilliseconds < timeoutMs)
            {
                if (PortOpen(port)) return true;
                Thread.Sleep(300);
            }
            return false;
        }

        private static bool Up(string url)
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
                req.Timeout = 1800;
                req.ReadWriteTimeout = 1800;
                req.Method = "GET";
                using (HttpWebResponse res = (HttpWebResponse)req.GetResponse())
                {
                    return (int)res.StatusCode >= 200 && (int)res.StatusCode < 500;
                }
            }
            catch
            {
                return false;
            }
        }

        private void OpenApp()
        {
            try
            {
                string edge = FindEdge();
                if (edge != null)
                {
                    ProcessStartInfo info = new ProcessStartInfo(edge,
                        "--app=" + Url + " --window-size=1440,1000");
                    info.UseShellExecute = true;
                    Process.Start(info);
                }
                else
                {
                    Process.Start(new ProcessStartInfo(Url) { UseShellExecute = true });
                }
            }
            catch
            {
                try { Process.Start(new ProcessStartInfo(Url) { UseShellExecute = true }); } catch { }
            }
        }

        private static string FindEdge()
        {
            string[] paths =
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Microsoft", "Edge", "Application", "msedge.exe")
            };
            foreach (string p in paths) if (File.Exists(p)) return p;
            return null;
        }

        private void StopAll()
        {
            // Let Spring close H2 cleanly. Killing the JVM directly can leave the
            // H2 file in a read-only state on the next launch.
            if (ownBackend)
            {
                try
                {
                    HttpWebRequest req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:18081/api/v1/system/shutdown");
                    req.Method = "POST";
                    req.Timeout = 3000;
                    req.ReadWriteTimeout = 3000;
                    req.ContentLength = 0;
                    using (HttpWebResponse res = (HttpWebResponse)req.GetResponse()) { }
                    if (backend != null) backend.WaitForExit(7000);
                }
                catch { }
            }

            try
            {
                if (ownNginx)
                {
                    string nginxDir = Path.Combine(baseDir, "nginx");
                    try
                    {
                        ProcessStartInfo info = new ProcessStartInfo(Path.Combine(nginxDir, "nginx.exe"),
                            "-p . -s stop");
                        info.WorkingDirectory = nginxDir;
                        info.UseShellExecute = false;
                        info.CreateNoWindow = true;
                        using (Process p = Process.Start(info))
                        {
                            if (p != null) p.WaitForExit(3000);
                        }
                    }
                    catch { }
                    Kill(nginx);
                }
            }
            catch { }
            if (ownDeepTutor)
            {
                try
                {
                    ProcessStartInfo info = new ProcessStartInfo("cmd.exe",
                        "/c \"" + Path.Combine(baseDir, "deep-tutor", "stop-deeptutor.cmd") + "\"");
                    info.WorkingDirectory = Path.Combine(baseDir, "deep-tutor");
                    info.UseShellExecute = false;
                    info.CreateNoWindow = true;
                    using (Process p = Process.Start(info)) { if (p != null) p.WaitForExit(8000); }
                }
                catch { }
                Kill(deepTutor);
            }
            if (ownDocs) Kill(docs);
            if (ownBackend && backend != null && !backend.HasExited) Kill(backend);

            // H2 is deliberately last: Spring must finish its shutdown before H2 closes.
            if (ownH2)
            {
                Log("stopping H2 last");
                StopWithTimeout(h2, 10000);
            }
            ownNginx = ownDocs = ownBackend = ownDeepTutor = ownH2 = false;
        }

        private void StopWithTimeout(Process p, int timeoutMs)
        {
            if (p == null || p.HasExited) return;
            try
            {
                if (!p.WaitForExit(timeoutMs))
                {
                    Log("process did not exit in time; forcing stop");
                    p.Kill();
                    p.WaitForExit(3000);
                }
            }
            catch { }
        }

        private static void Kill(Process p)
        {
            try
            {
                if (p != null && !p.HasExited)
                {
                    p.Kill();
                    p.WaitForExit(3000);
                }
            }
            catch { }
        }
    }
}
