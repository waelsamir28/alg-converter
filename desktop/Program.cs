using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Collections.Concurrent;
using System.Threading.Tasks;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using Forms = System.Windows.Forms;
using ImageMagick;
using Microsoft.Web.WebView2.Wpf;
using Microsoft.Web.WebView2.Core;

internal static class Program
{
    static readonly string[] Outputs = ["jpg", "png", "webp", "bmp", "tiff", "ico", "gif", "avif"];
    static readonly string[] Inputs = [..Outputs,"jpeg","heic","heif","dng","cr2","nef","arw","tif"];
    static bool Supported(string file) => Inputs.Contains(Path.GetExtension(file).TrimStart('.').ToLowerInvariant());
    static string Unique(string folder,string name,string extension)
    {
        for(int n=0;;n++) {
            string path=Path.Combine(folder,name+(n==0?"":$" ({n})")+extension);
            if(!File.Exists(path)&&!Directory.Exists(path)) return path;
        }
    }
    static string ConvertFile(string file,string format,string? output=null)
    {
        file=Path.GetFullPath(file);
        if(!Supported(file)||!Outputs.Contains(format)) throw new InvalidDataException("صيغة غير مدعومة");
        output??=Path.GetDirectoryName(file)!;
        Directory.CreateDirectory(output);
        var temp=Path.Combine(output,".alg-"+Guid.NewGuid()+"."+format);
        try {
            using(var source=File.Open(file,FileMode.Open,FileAccess.Read,FileShare.None))
            using(var image=new MagickImage(source)) { image.AutoOrient(); image.Write(temp); }
            var final=Unique(output,Path.GetFileNameWithoutExtension(file),"."+format);
            File.Move(temp,final);
            return final;
        } finally { if(File.Exists(temp)) File.Delete(temp); }
    }
    static int Cli(string[] args,int flag)
    {
        if(flag<1||flag+1>=args.Length)return 1;
        var format=args[flag+1].ToLowerInvariant(); if(!Outputs.Contains(format))return 2;
        try {
            var outIndex=Array.IndexOf(args,"--out");
            string? output=outIndex<0?null:Path.GetFullPath(args[outIndex+1]);
            var files=args.Take(flag).SelectMany(pattern=>{
                string full=Path.GetFullPath(pattern);
                return Directory.GetFiles(Path.GetDirectoryName(full)!,Path.GetFileName(full));
            }).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            if(files.Count==0)return 1;
            foreach(var file in files)ConvertFile(file,format,output);
            return 0;
        } catch {return 1;}
    }
    [STAThread] public static int Main(string[] args)
    {
        int flag=Array.IndexOf(args,"--to"); if(flag>=0)return Cli(args,flag);
        var app=new Application();
        if(args.Length==2&&args[0]=="--wheel"&&File.Exists(args[1]))return app.Run(Wheel(args[1]));
        var browser=new WebView2();
        var win=new Window {Title="ALG-CONVERT | محول الملفات المحلي الشامل",Width=1320,Height=890,MinWidth=740,MinHeight=540,Content=browser,WindowStartupLocation=WindowStartupLocation.CenterScreen,Background=Brushes.Black};
        using var tray=new Forms.NotifyIcon { Icon=System.Drawing.SystemIcons.Application,Text="ALG-CONVERT",Visible=true,ContextMenuStrip=new Forms.ContextMenuStrip()};
        bool quit=false;
        void Restore(){win.Show();win.WindowState=WindowState.Normal;win.Activate();}
        tray.DoubleClick+=(_,_)=>Restore();
        tray.ContextMenuStrip.Items.Add("فتح ALG-CONVERT",null,(_,_)=>Restore());
        tray.ContextMenuStrip.Items.Add("خروج كامل",null,(_,_)=>{quit=true;win.Close();});
        win.Closing+=(_,e)=>{if(!quit){e.Cancel=true;win.Hide();}};
        FileSystemWatcher? watcher=null;
        var pending=new ConcurrentDictionary<string,byte>(StringComparer.OrdinalIgnoreCase);
        async Task Init(){
            try {
                var local=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ALG-CONVERT","Profile");
                var env=await CoreWebView2Environment.CreateAsync(null,local);
                await browser.EnsureCoreWebView2Async(env);
                var core=browser.CoreWebView2;
                const string home="https://app.alg-convert.invalid/index.html";
                core.SetVirtualHostNameToFolderMapping("app.alg-convert.invalid",Path.Combine(AppContext.BaseDirectory,"web"),CoreWebView2HostResourceAccessKind.Deny);
                core.Settings.AreHostObjectsAllowed=false;
                core.Settings.AreDevToolsEnabled=false;
                core.NavigationStarting+=(_,e)=>e.Cancel=e.Uri!=home;
                core.NewWindowRequested+=(_,e)=>e.Handled=true;
                core.PermissionRequested+=(_,e)=>e.State=CoreWebView2PermissionState.Deny;
                void Post(object data){if(!quit)core.PostWebMessageAsJson(JsonSerializer.Serialize(data));}
                void Info(string message){if(quit)return;Post(new {message});if(!win.IsVisible||win.WindowState==WindowState.Minimized)tray.ShowBalloonTip(3500,"ALG-CONVERT",message,Forms.ToolTipIcon.Info);}
                async void ProcessNew(FileSystemWatcher instance,string file){
                    if(!Supported(file)||!pending.TryAdd(file,0))return;
                    try {
                        var root=instance.Path;
                        long last=-1;
                        for(int i=0;i<30;i++){
                            await Task.Delay(1000);if(instance!=watcher||!File.Exists(file))return;
                            var length=new FileInfo(file).Length;
                            if(length!=last||length==0){last=length;continue;}
                            try{using var check=File.Open(file,FileMode.Open,FileAccess.Read,FileShare.None);}catch(IOException){continue;}
                            var stamp=File.GetLastWriteTimeUtc(file);
                            var result=await Task.Run(()=>ConvertFile(file,"png",Path.Combine(root,"Converted")));
                            if(instance!=watcher||File.GetLastWriteTimeUtc(file)!=stamp)return;
                            var archive=Directory.CreateDirectory(Path.Combine(root,"Archive"));
                            File.Move(file,Unique(archive.FullName,Path.GetFileNameWithoutExtension(file),Path.GetExtension(file)));
                            Info("اكتمل التحويل: "+Path.GetFileName(result));return;
                        }
                        Info("الملف غير جاهز: "+Path.GetFileName(file));
                    } catch(Exception e){Info(e.Message);}finally{pending.TryRemove(file,out _);}
                }
                core.WebMessageReceived+=(_,e)=>{
                    if(e.Source!=home)return;
                    try {
                        var command=e.TryGetWebMessageAsString();
                        if(command=="stop"){watcher?.Dispose();watcher=null;Post(new{folder=""});}
                        if(command!="watch")return;
                        using var picker=new Forms.FolderBrowserDialog {Description="اختر مجلد الصور للمراقبة ونقل الأصول إلى Archive"};
                        if(picker.ShowDialog()!=Forms.DialogResult.OK)return;
                        watcher?.Dispose();var active=watcher=new FileSystemWatcher(picker.SelectedPath);
                        active.Created+=(_,eventArgs)=>win.Dispatcher.InvokeAsync(()=>ProcessNew(active,eventArgs.FullPath));
                        active.Renamed+=(_,eventArgs)=>win.Dispatcher.InvokeAsync(()=>ProcessNew(active,eventArgs.FullPath));
                        active.EnableRaisingEvents=true; Post(new{folder=active.Path});
                    }catch(Exception ex){Info(ex.Message);}
                };
                core.Navigate(home);
            }catch(Exception error){MessageBox.Show(error.Message,"ALG-CONVERT · WebView2");quit=true;app.Shutdown(1);}
        }
        win.Loaded+=async (_,_)=>{if(args.Contains("--tray"))win.Hide();await Init();};
        int code=app.Run(win);watcher?.Dispose();browser.Dispose();return code;
    }
    static Window Wheel(string file){
        var canvas=new Canvas();var pt=Forms.Cursor.Position;
        var window=new Window{WindowStyle=WindowStyle.None,AllowsTransparency=true,Background=Brushes.Transparent,Topmost=true,ShowInTaskbar=false,Width=400,Height=400,ResizeMode=ResizeMode.NoResize,Content=canvas};
        window.SourceInitialized+=(_,_)=>{var dpi=VisualTreeHelper.GetDpi(window);var screen=Forms.Screen.FromPoint(pt).WorkingArea;window.Left=Math.Max(screen.Left/dpi.DpiScaleX,Math.Min(pt.X/dpi.DpiScaleX-200,screen.Right/dpi.DpiScaleX-400));window.Top=Math.Max(screen.Top/dpi.DpiScaleY,Math.Min(pt.Y/dpi.DpiScaleY-200,screen.Bottom/dpi.DpiScaleY-400));};
        window.KeyDown+=(_,e)=>{if(e.Key==Key.Escape)window.Close();};
        for(int i=0;i<=Outputs.Length;i++){
            string? format=i==Outputs.Length?null:Outputs[i];double angle=i*2*Math.PI/Outputs.Length,r=format==null?0:142;
            var tile=new Border{Width=86,Height=70,CornerRadius=new CornerRadius(24),Background=new SolidColorBrush(format==null?Color.FromRgb(255,85,34):Color.FromRgb(28,36,51)),Cursor=Cursors.Hand,Child=new TextBlock{Text=format?.ToUpperInvariant()??"إغلاق",HorizontalAlignment=HorizontalAlignment.Center,VerticalAlignment=VerticalAlignment.Center,Foreground=Brushes.White,FontWeight=FontWeights.Bold}};
            Canvas.SetLeft(tile,157+r*Math.Sin(angle));Canvas.SetTop(tile,165-r*Math.Cos(angle));canvas.Children.Add(tile);
            tile.MouseLeftButtonUp+=async (_,_)=>{if(format!=null){window.IsEnabled=false;try{var path=await Task.Run(()=>ConvertFile(file,format));MessageBox.Show(path,"ALG-CONVERT · تم الحفظ");}catch(Exception ex){MessageBox.Show(ex.Message,"ALG-CONVERT");}}window.Close();};
        }
        return window;
    }
}
