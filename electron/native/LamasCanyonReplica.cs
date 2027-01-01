using System;
using System.Collections.Generic;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace LamasCanyonReplica
{
    internal static class Native
    {
        public const int DWM_TNP_RECTDESTINATION = 0x00000001;
        public const int DWM_TNP_RECTSOURCE = 0x00000002;
        public const int DWM_TNP_OPACITY = 0x00000004;
        public const int DWM_TNP_VISIBLE = 0x00000008;
        public const int DWM_TNP_SOURCECLIENTAREAONLY = 0x00000010;

        public const int GWL_EXSTYLE = -20;
        public const int WS_EX_LAYERED = 0x00080000;
        public const int WS_EX_TRANSPARENT = 0x00000020;

        public const int WM_NCHITTEST = 0x0084;
        public const int HTCLIENT = 1;
        public const int HTCAPTION = 2;
        public const int HTLEFT = 10;
        public const int HTRIGHT = 11;
        public const int HTTOP = 12;
        public const int HTTOPLEFT = 13;
        public const int HTTOPRIGHT = 14;
        public const int HTBOTTOM = 15;
        public const int HTBOTTOMLEFT = 16;
        public const int HTBOTTOMRIGHT = 17;

        [StructLayout(LayoutKind.Sequential)]
        public struct RECT
        {
            public int Left, Top, Right, Bottom;
            public RECT(int l, int t, int r, int b) { Left = l; Top = t; Right = r; Bottom = b; }
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct PSIZE
        {
            public int x, y;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct DWM_THUMBNAIL_PROPERTIES
        {
            public int dwFlags;
            public RECT rcDestination;
            public RECT rcSource;
            public byte opacity;
            [MarshalAs(UnmanagedType.Bool)]
            public bool fVisible;
            [MarshalAs(UnmanagedType.Bool)]
            public bool fSourceClientAreaOnly;
        }

        [DllImport("dwmapi.dll")]
        public static extern int DwmRegisterThumbnail(IntPtr dest, IntPtr src, out IntPtr thumb);

        [DllImport("dwmapi.dll")]
        public static extern int DwmUnregisterThumbnail(IntPtr thumb);

        [DllImport("dwmapi.dll")]
        public static extern int DwmQueryThumbnailSourceSize(IntPtr thumb, out PSIZE size);

        [DllImport("dwmapi.dll")]
        public static extern int DwmUpdateThumbnailProperties(IntPtr thumb, ref DWM_THUMBNAIL_PROPERTIES props);

        [DllImport("user32.dll")]
        public static extern bool IsWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        [DllImport("user32.dll")]
        public static extern bool IsIconic(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll")]
        public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);
    }

    public class ReplicaForm : Form
    {
        private readonly IntPtr _sourceHwnd;
        private IntPtr _thumb = IntPtr.Zero;
        private Native.PSIZE _srcSize;
        private bool _hasCrop = false;
        private RectangleF _cropNorm = new RectangleF(0, 0, 1, 1);
        private bool _cropSelecting = false;
        private Point _dragStart;
        private Point _dragCur;
        private bool _compactMode = false;
        private bool _clickThrough = false;
        private bool _clientAreaOnly = true;
        private bool _isFullscreen = false;
        private Rectangle _restoreBounds;

        private readonly Panel _toolbar;
        private readonly Label _titleLabel;
        private readonly Button _pinBtn;
        private readonly Button _cropBtn;
        private readonly Button _compactBtn;
        private readonly Button _ghostBtn;
        private readonly Button _closeBtn;
        private readonly TrackBar _opacityBar;
        private readonly Timer _watchTimer;

        public ReplicaForm(IntPtr sourceHwnd, string title, int width, int height, double opacity, bool topMost)
        {
            _sourceHwnd = sourceHwnd;
            Text = "LamasCanyon Replica — " + title;
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.CenterScreen;
            Size = new Size(Math.Max(260, width), Math.Max(180, height));
            MinimumSize = new Size(220, 150);
            BackColor = Color.FromArgb(10, 18, 32);
            TopMost = topMost;
            Opacity = Math.Min(1.0, Math.Max(0.25, opacity));
            DoubleBuffered = true;
            KeyPreview = true;

            _toolbar = new Panel
            {
                Dock = DockStyle.Top,
                Height = 32,
                BackColor = Color.FromArgb(15, 23, 42),
                Padding = new Padding(8, 3, 6, 3)
            };

            _titleLabel = new Label
            {
                Text = title,
                ForeColor = Color.FromArgb(250, 204, 21),
                Font = new Font("Segoe UI", 9f, FontStyle.Bold),
                AutoEllipsis = true,
                Dock = DockStyle.Fill,
                TextAlign = ContentAlignment.MiddleLeft
            };
            _titleLabel.MouseDown += (s, e) =>
            {
                if (e.Button == MouseButtons.Left)
                {
                    ReleaseCaptureAndDrag();
                }
            };
            _titleLabel.DoubleClick += (s, e) => ToggleFullscreen();

            var btnFlow = new FlowLayoutPanel
            {
                Dock = DockStyle.Right,
                Width = 250,
                FlowDirection = FlowDirection.RightToLeft,
                WrapContents = false,
                BackColor = Color.Transparent
            };

            _closeBtn = MakeBtn("✕", Color.FromArgb(248, 113, 113), "Kapat");
            _closeBtn.Click += (s, e) => Close();

            _compactBtn = MakeBtn("▣", Color.Gainsboro, "Kompakt Mod (Ctrl+H)");
            _compactBtn.Click += (s, e) => ToggleCompact();

            _ghostBtn = MakeBtn("👻", Color.Gainsboro, "Tıklama Geçirgenliği (Ctrl+G)");
            _ghostBtn.Click += (s, e) => ToggleClickThrough();

            _cropBtn = MakeBtn("✂", Color.Gainsboro, "Bölge Kırp");
            _cropBtn.Click += (s, e) =>
            {
                if (_hasCrop)
                {
                    _hasCrop = false;
                    _cropNorm = new RectangleF(0, 0, 1, 1);
                    UpdateThumbnail();
                }
                else
                {
                    _cropSelecting = !_cropSelecting;
                    Cursor = _cropSelecting ? Cursors.Cross : Cursors.Default;
                }
            };

            _pinBtn = MakeBtn("📌", topMost ? Color.FromArgb(56, 189, 248) : Color.Gray, "Her Zaman Üstte (Ctrl+T)");
            _pinBtn.Click += (s, e) => ToggleTopMost();

            _opacityBar = new TrackBar
            {
                Minimum = 25,
                Maximum = 100,
                Value = (int)Math.Round(Opacity * 100),
                TickStyle = TickStyle.None,
                AutoSize = false,
                Width = 72,
                Height = 24,
                BackColor = Color.FromArgb(15, 23, 42)
            };
            _opacityBar.ValueChanged += (s, e) => Opacity = _opacityBar.Value / 100.0;

            btnFlow.Controls.Add(_closeBtn);
            btnFlow.Controls.Add(_compactBtn);
            btnFlow.Controls.Add(_ghostBtn);
            btnFlow.Controls.Add(_cropBtn);
            btnFlow.Controls.Add(_pinBtn);
            btnFlow.Controls.Add(_opacityBar);

            _toolbar.Controls.Add(_titleLabel);
            _toolbar.Controls.Add(btnFlow);
            Controls.Add(_toolbar);

            ContextMenuStrip = BuildContextMenu();

            _watchTimer = new Timer { Interval = 500 };
            _watchTimer.Tick += (s, e) =>
            {
                if (!Native.IsWindow(_sourceHwnd))
                {
                    _watchTimer.Stop();
                    Close();
                }
                else
                {
                    UpdateThumbnail();
                }
            };
        }

        private static Button MakeBtn(string text, Color fg, string tip)
        {
            var b = new Button
            {
                Text = text,
                ForeColor = fg,
                FlatStyle = FlatStyle.Flat,
                Width = 28,
                Height = 24,
                Margin = new Padding(1),
                Font = new Font("Segoe UI", 8.5f, FontStyle.Bold),
                Cursor = Cursors.Hand
            };
            b.FlatAppearance.BorderSize = 0;
            b.FlatAppearance.MouseOverBackColor = Color.FromArgb(30, 41, 59);
            new ToolTip().SetToolTip(b, tip);
            return b;
        }

        [DllImport("user32.dll")]
        private static extern bool ReleaseCapture();

        [DllImport("user32.dll")]
        private static extern IntPtr SendMessage(IntPtr hWnd, int Msg, int wParam, int lParam);

        private void ReleaseCaptureAndDrag()
        {
            ReleaseCapture();
            SendMessage(Handle, 0xA1, 2, 0);
        }

        protected override void OnShown(EventArgs e)
        {
            base.OnShown(e);
            RegisterDwm();
            _watchTimer.Start();
        }

        private void RegisterDwm()
        {
            if (_thumb != IntPtr.Zero)
            {
                Native.DwmUnregisterThumbnail(_thumb);
                _thumb = IntPtr.Zero;
            }
            if (Native.DwmRegisterThumbnail(Handle, _sourceHwnd, out _thumb) == 0 && _thumb != IntPtr.Zero)
            {
                Native.DwmQueryThumbnailSourceSize(_thumb, out _srcSize);
                UpdateThumbnail();
            }
        }

        private void UpdateThumbnail()
        {
            if (_thumb == IntPtr.Zero) return;
            Native.DwmQueryThumbnailSourceSize(_thumb, out _srcSize);
            if (_srcSize.x <= 0 || _srcSize.y <= 0) return;

            int topOffset = _toolbar.Visible ? _toolbar.Height : 0;
            int destW = Math.Max(1, ClientSize.Width - 2);
            int destH = Math.Max(1, ClientSize.Height - topOffset - 2);

            int sx = _hasCrop ? (int)(_cropNorm.X * _srcSize.x) : 0;
            int sy = _hasCrop ? (int)(_cropNorm.Y * _srcSize.y) : 0;
            int sr = _hasCrop ? (int)((_cropNorm.X + _cropNorm.Width) * _srcSize.x) : _srcSize.x;
            int sb = _hasCrop ? (int)((_cropNorm.Y + _cropNorm.Height) * _srcSize.y) : _srcSize.y;

            // Preserve aspect ratio inside destination rectangle
            int cropW = Math.Max(1, sr - sx);
            int cropH = Math.Max(1, sb - sy);
            double scale = Math.Min((double)destW / cropW, (double)destH / cropH);
            int fitW = Math.Max(1, (int)(cropW * scale));
            int fitH = Math.Max(1, (int)(cropH * scale));
            int dx = 1 + (destW - fitW) / 2;
            int dy = topOffset + 1 + (destH - fitH) / 2;

            var props = new Native.DWM_THUMBNAIL_PROPERTIES
            {
                dwFlags = Native.DWM_TNP_VISIBLE | Native.DWM_TNP_RECTDESTINATION | Native.DWM_TNP_RECTSOURCE | Native.DWM_TNP_OPACITY | Native.DWM_TNP_SOURCECLIENTAREAONLY,
                fVisible = true,
                opacity = 255,
                fSourceClientAreaOnly = _clientAreaOnly,
                rcSource = new Native.RECT(sx, sy, sr, sb),
                rcDestination = new Native.RECT(dx, dy, dx + fitW, dy + fitH)
            };
            Native.DwmUpdateThumbnailProperties(_thumb, ref props);
        }

        protected override void OnResize(EventArgs e)
        {
            base.OnResize(e);
            UpdateThumbnail();
            Invalidate();
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            using (var pen = new Pen(Color.FromArgb(56, 189, 248), 1))
            {
                e.Graphics.DrawRectangle(pen, 0, 0, Width - 1, Height - 1);
            }
            if (_cropSelecting && _dragStart != Point.Empty && _dragCur != Point.Empty)
            {
                int x = Math.Min(_dragStart.X, _dragCur.X);
                int y = Math.Min(_dragStart.Y, _dragCur.Y);
                int w = Math.Abs(_dragCur.X - _dragStart.X);
                int h = Math.Abs(_dragCur.Y - _dragStart.Y);
                using (var brush = new SolidBrush(Color.FromArgb(60, 250, 204, 21)))
                using (var pen = new Pen(Color.FromArgb(250, 204, 21), 2))
                {
                    e.Graphics.FillRectangle(brush, x, y, w, h);
                    e.Graphics.DrawRectangle(pen, x, y, w, h);
                }
            }
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            if (_cropSelecting && e.Button == MouseButtons.Left)
            {
                _dragStart = e.Location;
                _dragCur = e.Location;
            }
            else if (e.Button == MouseButtons.Left && e.Clicks == 2)
            {
                ToggleFullscreen();
            }
            else if (e.Button == MouseButtons.Left)
            {
                ReleaseCaptureAndDrag();
            }
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            base.OnMouseMove(e);
            if (_cropSelecting && e.Button == MouseButtons.Left)
            {
                _dragCur = e.Location;
                Invalidate();
            }
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            base.OnMouseUp(e);
            if (_cropSelecting && e.Button == MouseButtons.Left)
            {
                int topOffset = _toolbar.Visible ? _toolbar.Height : 0;
                int availW = Math.Max(1, ClientSize.Width - 2);
                int availH = Math.Max(1, ClientSize.Height - topOffset - 2);
                float x1 = Math.Max(0, Math.Min(availW, _dragStart.X - 1)) / (float)availW;
                float y1 = Math.Max(0, Math.Min(availH, _dragStart.Y - topOffset - 1)) / (float)availH;
                float x2 = Math.Max(0, Math.Min(availW, e.X - 1)) / (float)availW;
                float y2 = Math.Max(0, Math.Min(availH, e.Y - topOffset - 1)) / (float)availH;
                float nx = Math.Min(x1, x2);
                float ny = Math.Min(y1, y2);
                float nw = Math.Abs(x2 - x1);
                float nh = Math.Abs(y2 - y1);
                if (nw > 0.04f && nh > 0.04f)
                {
                    _cropNorm = new RectangleF(nx, ny, nw, nh);
                    _hasCrop = true;
                }
                _cropSelecting = false;
                _dragStart = Point.Empty;
                _dragCur = Point.Empty;
                Cursor = Cursors.Default;
                UpdateThumbnail();
                Invalidate();
            }
        }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            base.OnKeyDown(e);
            if (e.KeyCode == Keys.Escape)
            {
                if (_cropSelecting)
                {
                    _cropSelecting = false;
                    Cursor = Cursors.Default;
                    Invalidate();
                }
                else if (_isFullscreen)
                {
                    ToggleFullscreen();
                }
            }
            else if (e.Control && e.KeyCode == Keys.T) ToggleTopMost();
            else if (e.Control && e.KeyCode == Keys.H) ToggleCompact();
            else if (e.Control && e.KeyCode == Keys.G) ToggleClickThrough();
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == Native.WM_NCHITTEST && !_isFullscreen && !_cropSelecting)
            {
                base.WndProc(ref m);
                if ((int)m.Result == Native.HTCLIENT)
                {
                    Point pt = PointToClient(new Point(m.LParam.ToInt32()));
                    const int grip = 8;
                    if (pt.X <= grip && pt.Y <= grip) m.Result = (IntPtr)Native.HTTOPLEFT;
                    else if (pt.X >= ClientSize.Width - grip && pt.Y <= grip) m.Result = (IntPtr)Native.HTTOPRIGHT;
                    else if (pt.X <= grip && pt.Y >= ClientSize.Height - grip) m.Result = (IntPtr)Native.HTBOTTOMLEFT;
                    else if (pt.X >= ClientSize.Width - grip && pt.Y >= ClientSize.Height - grip) m.Result = (IntPtr)Native.HTBOTTOMRIGHT;
                    else if (pt.X <= grip) m.Result = (IntPtr)Native.HTLEFT;
                    else if (pt.X >= ClientSize.Width - grip) m.Result = (IntPtr)Native.HTRIGHT;
                    else if (pt.Y <= grip) m.Result = (IntPtr)Native.HTTOP;
                    else if (pt.Y >= ClientSize.Height - grip) m.Result = (IntPtr)Native.HTBOTTOM;
                }
                return;
            }
            base.WndProc(ref m);
        }

        private void ToggleTopMost()
        {
            TopMost = !TopMost;
            _pinBtn.ForeColor = TopMost ? Color.FromArgb(56, 189, 248) : Color.Gray;
        }

        private void ToggleCompact()
        {
            _compactMode = !_compactMode;
            _toolbar.Visible = !_compactMode;
            UpdateThumbnail();
        }

        private void ToggleClickThrough()
        {
            _clickThrough = !_clickThrough;
            int ex = Native.GetWindowLong(Handle, Native.GWL_EXSTYLE);
            if (_clickThrough)
                Native.SetWindowLong(Handle, Native.GWL_EXSTYLE, ex | Native.WS_EX_LAYERED | Native.WS_EX_TRANSPARENT);
            else
                Native.SetWindowLong(Handle, Native.GWL_EXSTYLE, ex & ~Native.WS_EX_TRANSPARENT);
            _ghostBtn.ForeColor = _clickThrough ? Color.FromArgb(250, 204, 21) : Color.Gainsboro;
        }

        private void ToggleFullscreen()
        {
            if (!_isFullscreen)
            {
                _restoreBounds = Bounds;
                _isFullscreen = true;
                Bounds = Screen.FromControl(this).Bounds;
            }
            else
            {
                _isFullscreen = false;
                Bounds = _restoreBounds;
            }
            UpdateThumbnail();
        }

        private ContextMenuStrip BuildContextMenu()
        {
            var menu = new ContextMenuStrip();
            menu.Items.Add("Her Zaman Üstte (Ctrl+T)", null, (s, e) => ToggleTopMost());
            menu.Items.Add("Kompakt Mod / Başlığı Gizle (Ctrl+H)", null, (s, e) => ToggleCompact());
            menu.Items.Add("Sadece İstemci Alanı (Kenarlıksız)", null, (s, e) => { _clientAreaOnly = !_clientAreaOnly; UpdateThumbnail(); });
            menu.Items.Add("Bölge Kırp / Sıfırla", null, (s, e) => _cropBtn.PerformClick());
            menu.Items.Add("Tıklama Geçirgenliği (Ctrl+G)", null, (s, e) => ToggleClickThrough());
            menu.Items.Add("Hedef Pencereyi Öne Getir", null, (s, e) =>
            {
                if (Native.IsIconic(_sourceHwnd)) Native.ShowWindow(_sourceHwnd, 9);
                Native.SetForegroundWindow(_sourceHwnd);
            });
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Kapat", null, (s, e) => Close());
            return menu;
        }

        protected override void OnFormClosed(FormClosedEventArgs e)
        {
            _watchTimer.Stop();
            if (_thumb != IntPtr.Zero)
            {
                Native.DwmUnregisterThumbnail(_thumb);
                _thumb = IntPtr.Zero;
            }
            base.OnFormClosed(e);
        }
    }

    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            IntPtr hwnd = IntPtr.Zero;
            string title = "Window Replica";
            int width = 520;
            int height = 320;
            double opacity = 0.95;
            bool topMost = true;

            for (int i = 0; i < args.Length - 1; i++)
            {
                switch (args[i])
                {
                    case "--hwnd":
                        long val;
                        if (long.TryParse(args[i + 1], out val)) hwnd = new IntPtr(val);
                        break;
                    case "--title":
                        title = args[i + 1];
                        break;
                    case "--width":
                        int.TryParse(args[i + 1], out width);
                        break;
                    case "--height":
                        int.TryParse(args[i + 1], out height);
                        break;
                    case "--opacity":
                        double.TryParse(args[i + 1], System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out opacity);
                        break;
                    case "--topmost":
                        topMost = args[i + 1] != "0";
                        break;
                }
            }

            if (hwnd == IntPtr.Zero || !Native.IsWindow(hwnd))
            {
                return;
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new ReplicaForm(hwnd, title, width, height, opacity, topMost));
        }
    }
}
