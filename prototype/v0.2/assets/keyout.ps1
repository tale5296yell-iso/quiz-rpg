# Blue-screen cutout and resize for generated art (Windows .NET only, no extra packages).
#   monster : keyout.ps1 -In raw\kinokon.jpg -Out kinokon.png
#   blink   : keyout.ps1 -In raw\kinokon-blink.jpg -Out kinokon-blink.png -Crop "407,324,1191,1444"   (same crop as the base image)
#   backdrop: keyout.ps1 -In raw\bg-battle-forest.jpg -Out bg-battle-forest.jpg -NoKey -MaxSize 1000
param([string]$In, [string]$Out, [int]$MaxSize = 720, [int]$Margin = 12, [string]$Crop = "", [switch]$NoKey, [int]$Quality = 84)
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.Linq;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
public static class KeyOut {
  // key strength k = b - max(r,g): background ~170+, subject < 40
  public static string Run(string inPath, string outPath, int maxSize, int margin, string crop, bool noKey, int quality) {
    var src = new Bitmap(inPath);
    int w = src.Width, h = src.Height;
    var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(bmp)) g.DrawImage(src, 0, 0, w, h);
    int minX = 0, minY = 0, maxX = w - 1, maxY = h - 1;
    if (!noKey) {
      var rect = new Rectangle(0, 0, w, h);
      var data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
      int n = w * h * 4; var px = new byte[n];
      Marshal.Copy(data.Scan0, px, 0, n);
      minX = w; minY = h; maxX = -1; maxY = -1;
      for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
        int i = (y * w + x) * 4;
        int b = px[i], gg = px[i + 1], r = px[i + 2];
        int mx = Math.Max(r, gg);
        double a = 1.0 - ((b - mx) - 50.0) / 80.0;
        if (a < 0) a = 0; if (a > 1) a = 1;
        if (b > mx) b = mx; // despill
        px[i] = (byte)b; px[i + 3] = (byte)Math.Round(a * 255);
        if (a > 0.5) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      }
      Marshal.Copy(px, 0, data.Scan0, n);
      bmp.UnlockBits(data);
      minX = Math.Max(0, minX - margin); minY = Math.Max(0, minY - margin);
      maxX = Math.Min(w - 1, maxX + margin); maxY = Math.Min(h - 1, maxY + margin);
    }
    if (crop != "") {
      var c = crop.Split(',').Select(s => int.Parse(s.Trim())).ToArray();
      minX = c[0]; minY = c[1]; maxX = c[0] + c[2] - 1; maxY = c[1] + c[3] - 1;
    }
    int cw = maxX - minX + 1, ch = maxY - minY + 1;
    double sc = Math.Min(1.0, (double)maxSize / Math.Max(cw, ch));
    int ow = (int)Math.Round(cw * sc), oh = (int)Math.Round(ch * sc);
    var outBmp = new Bitmap(ow, oh, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(outBmp)) {
      g.InterpolationMode = InterpolationMode.HighQualityBicubic;
      g.PixelOffsetMode = PixelOffsetMode.HighQuality;
      g.CompositingMode = CompositingMode.SourceCopy;
      g.DrawImage(bmp, new Rectangle(0, 0, ow, oh), new Rectangle(minX, minY, cw, ch), GraphicsUnit.Pixel);
    }
    if (outPath.EndsWith(".jpg", StringComparison.OrdinalIgnoreCase)) {
      var enc = ImageCodecInfo.GetImageEncoders().First(e => e.MimeType == "image/jpeg");
      var ps = new EncoderParameters(1);
      ps.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, (long)quality);
      outBmp.Save(outPath, enc, ps);
    } else outBmp.Save(outPath, ImageFormat.Png);
    return ow + "x" + oh + " (crop " + minX + "," + minY + "," + cw + "," + ch + ")";
  }
}
"@
[KeyOut]::Run($In, $Out, $MaxSize, $Margin, $Crop, [bool]$NoKey, $Quality)
