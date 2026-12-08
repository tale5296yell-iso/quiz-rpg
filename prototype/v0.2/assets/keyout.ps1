param([string]$In, [string]$Out, [int]$MaxSize = 720, [int]$Margin = 12)
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
public static class KeyOut {
  // blue-screen key: k = b - max(r,g). background ~ 170+, subject < 40
  public static string Run(string inPath, string outPath, int maxSize, int margin) {
    var src = new Bitmap(inPath);
    int w = src.Width, h = src.Height;
    var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(bmp)) g.DrawImage(src, 0, 0, w, h);
    var rect = new Rectangle(0, 0, w, h);
    var data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    int n = w * h * 4; var px = new byte[n];
    Marshal.Copy(data.Scan0, px, 0, n);
    int minX = w, minY = h, maxX = -1, maxY = -1;
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
      int i = (y * w + x) * 4;
      int b = px[i], gg = px[i + 1], r = px[i + 2];
      int mx = Math.Max(r, gg);
      double k = b - mx;
      double a = 1.0 - (k - 50.0) / (130.0 - 50.0);
      if (a < 0) a = 0; if (a > 1) a = 1;
      // despill: pull blue down to the other channels
      if (b > mx) b = mx;
      px[i] = (byte)b; px[i + 3] = (byte)Math.Round(a * 255);
      if (a > 0.5) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    Marshal.Copy(px, 0, data.Scan0, n);
    bmp.UnlockBits(data);
    minX = Math.Max(0, minX - margin); minY = Math.Max(0, minY - margin);
    maxX = Math.Min(w - 1, maxX + margin); maxY = Math.Min(h - 1, maxY + margin);
    int cw = maxX - minX + 1, ch = maxY - minY + 1;
    double s = Math.Min(1.0, (double)maxSize / Math.Max(cw, ch));
    int ow = (int)Math.Round(cw * s), oh = (int)Math.Round(ch * s);
    var outBmp = new Bitmap(ow, oh, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(outBmp)) {
      g.InterpolationMode = InterpolationMode.HighQualityBicubic;
      g.PixelOffsetMode = PixelOffsetMode.HighQuality;
      g.CompositingMode = CompositingMode.SourceCopy;
      g.DrawImage(bmp, new Rectangle(0, 0, ow, oh), new Rectangle(minX, minY, cw, ch), GraphicsUnit.Pixel);
    }
    outBmp.Save(outPath, ImageFormat.Png);
    return ow + "x" + oh + " (crop " + minX + "," + minY + " " + cw + "x" + ch + ")";
  }
}
"@
[KeyOut]::Run($In, $Out, $MaxSize, $Margin)
