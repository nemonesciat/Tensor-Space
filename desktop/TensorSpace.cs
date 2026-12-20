using System;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class TensorSpace : Form {
    const string Home = "https://tensor-space.invalid/";
    readonly WebView2 view = new WebView2();

    [STAThread]
    static void Main() {
        Application.EnableVisualStyles();
        Application.Run(new TensorSpace());
    }

    TensorSpace() {
        Text = "Tensor Space";
        Width = 1440;
        Height = 930;
        WindowState = FormWindowState.Maximized;
        view.Dock = DockStyle.Fill;
        Controls.Add(view);
        Shown += Start;
    }

    async void Start(object sender, EventArgs args) {
        try {
            var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TensorSpace", "Profile");
            var environment = await CoreWebView2Environment.CreateAsync(null, profile);
            await view.EnsureCoreWebView2Async(environment);
            var core = view.CoreWebView2;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.NavigationStarting += (s,e) => e.Cancel = e.Uri.Split('#')[0] != Home;
            core.NewWindowRequested += (s,e) => e.Handled = true;
            core.PermissionRequested += (s,e) => e.State = CoreWebView2PermissionState.Deny;
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (s,e) => {
                var uri = new Uri(e.Request.Uri);
                if (uri.Scheme == "blob" || uri.Scheme == "data") return;
                if (uri.GetLeftPart(UriPartial.Path) == Home) {
                    var html = Assembly.GetExecutingAssembly().GetManifestResourceStream("Workbench");
                    e.Response = environment.CreateWebResourceResponse(html, 200, "OK", "Content-Type: text/html; charset=utf-8");
                } else {
                    e.Response = environment.CreateWebResourceResponse(null, 403, "Offline", "");
                }
            };
            core.Navigate(Home);
        } catch (Exception error) {
            MessageBox.Show("Tensor Space requires the Microsoft Edge WebView2 Runtime.\n" + error.Message, Text);
            Close();
        }
    }
}
