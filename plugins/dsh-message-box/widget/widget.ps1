Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms, System.Drawing
Add-Type -Namespace Win32 -Name Native -MemberDefinition @'
public delegate bool EnumProc(IntPtr hWnd, IntPtr lParam);
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
[DllImport("user32.dll")] public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
[DllImport("user32.dll")] public static extern IntPtr SetFocus(IntPtr hWnd);
[DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr insertAfter, int x, int y, int cx, int cy, uint flags);
[DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
[DllImport("user32.dll")] public static extern bool SwitchToThisWindow(IntPtr hWnd, bool fAltTab);
[DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc callback, IntPtr lParam);
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint procId);
[DllImport("user32.dll")] public static extern int GetWindowText(IntPtr hWnd, System.Text.StringBuilder text, int max);
[DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
[DllImport("user32.dll")] public static extern bool GetWindowPlacement(IntPtr hWnd, ref WINDOWPLACEMENT placement);
[DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string win);
[DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
[DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, System.UIntPtr dwExtraInfo);
public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
public struct POINT { public int X; public int Y; }
public struct WINDOWPLACEMENT { public int length; public int flags; public int showCmd; public POINT ptMinPosition; public POINT ptMaxPosition; public RECT rcNormalPosition; }
'@

$script:instanceMutex = New-Object System.Threading.Mutex($false, 'Local\DSHMessageBoxWidget')
if (-not $script:instanceMutex.WaitOne(0)) { exit }

$ErrorActionPreference = 'SilentlyContinue'
$dataPath = Join-Path $env:USERPROFILE '.dsh\message-box-live.json'
$dismissedPath = Join-Path $env:USERPROFILE '.dsh\message-box-widget-dismissed.json'
$exeFallback = 'D:\Programs\DeepSeek Harness\DeepSeek Harness.exe'
$logPath = Join-Path $env:USERPROFILE '.dsh\message-box-widget.log'
function Log([string]$message) {
  try { Add-Content -Path $logPath -Value ((Get-Date).ToString('HH:mm:ss') + ' ' + $message) -Encoding UTF8 } catch {}
}
$known = @{}
$dismissed = @{}
$toastWindow = $null
$toastTimer = $null
$positionPath = Join-Path $env:USERPROFILE '.dsh\message-box-widget-position.json'
$area0 = [System.Windows.SystemParameters]::WorkArea
$anchor = @{ right = $area0.Right - 18; bottom = $area0.Bottom - 18 }
if (Test-Path $positionPath) {
  try {
    $savedPos = Get-Content $positionPath -Raw | ConvertFrom-Json
    if ($savedPos.right -and $savedPos.bottom) {
      $anchor = @{ right = [double]$savedPos.right; bottom = [double]$savedPos.bottom }
    }
  } catch {}
}
$script:anchor = $anchor

if (Test-Path $dismissedPath) {
  try {
    $saved = Get-Content $dismissedPath -Raw | ConvertFrom-Json
    foreach ($id in @($saved.dismissed)) { if ($id) { $dismissed[[string]$id] = $true } }
  } catch {}
}

function Save-Dismissed {
  try {
    $payload = @{ dismissed = @($dismissed.Keys) } | ConvertTo-Json -Compress
    Set-Content -Path $dismissedPath -Value $payload -Encoding UTF8
  } catch {}
}

function Brush([string]$hex) {
  return (New-Object System.Windows.Media.BrushConverter).ConvertFromString($hex)
}

function Get-DshProcess {
  return Get-Process 'DeepSeek Harness' -ErrorAction SilentlyContinue |
    Where-Object { $_.MainWindowHandle -ne 0 } |
    Select-Object -First 1
}

function Test-DshVisible {
  $handle = Find-DshHandle
  if ($handle -eq [IntPtr]::Zero) { return $false }
  if (-not [Win32.Native]::IsWindowVisible($handle)) { return $false }
  if ([Win32.Native]::IsIconic($handle)) { return $false }
  return $true
}

function Focus-DshWindow([IntPtr]$handle) {
  if ($handle -eq [IntPtr]::Zero) { return }
  [Win32.Native]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
  [Win32.Native]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  $foregroundPid = 0
  $foregroundThread = [Win32.Native]::GetWindowThreadProcessId([Win32.Native]::GetForegroundWindow(), [ref]$foregroundPid)
  $currentThread = [Win32.Native]::GetCurrentThreadId()
  [void][Win32.Native]::AttachThreadInput($currentThread, $foregroundThread, $true)
  [void][Win32.Native]::SetForegroundWindow($handle)
  [void][Win32.Native]::SetFocus($handle)
  [void][Win32.Native]::AttachThreadInput($currentThread, $foregroundThread, $false)
  [void][Win32.Native]::SwitchToThisWindow($handle, $true)
}

function Click-DshTray {
  $hostWindow = [Win32.Native]::FindWindowEx([IntPtr]::Zero, [IntPtr]::Zero, 'Electron_NotifyIconHostWindow', $null)
  if ($hostWindow -eq [IntPtr]::Zero) { return $false }
  for ($iconId = 2; $iconId -le 8; $iconId++) {
    [void][Win32.Native]::PostMessage($hostWindow, 0x8001, [IntPtr]$iconId, [IntPtr]0x0201)
    Start-Sleep -Milliseconds 260
    $current = Find-DshHandle
    if ($current -ne [IntPtr]::Zero -and [Win32.Native]::IsWindowVisible($current)) { return $true }
  }
  return $false
}

function Show-Dsh {
  Log 'Show-Dsh'
  $handle = Find-DshHandle
  Log ("handle=" + $handle)
  $hidden = ($handle -eq [IntPtr]::Zero) -or (-not [Win32.Native]::IsWindowVisible($handle))
  if ($hidden) {
    $clicked = Click-DshTray
    Log ("tray click=" + $clicked)
    if ($clicked) {
      $handle = Find-DshHandle
      Focus-DshWindow $handle
      Log 'restored via tray click'
      return
    }
  }
  if ($handle -ne [IntPtr]::Zero) {
    [void][Win32.Native]::ShowWindow($handle, 5)
    [void][Win32.Native]::ShowWindow($handle, 6)
    Start-Sleep -Milliseconds 220
    [void][Win32.Native]::ShowWindow($handle, 9)
    [void][Win32.Native]::SetWindowPos($handle, [IntPtr]::Zero, 0, 0, 0, 0, 0x0027)
    Focus-DshWindow $handle
    $bounds = New-Object Win32.Native+RECT
    [void][Win32.Native]::GetWindowRect($handle, [ref]$bounds)
    $width = [Math]::Max(200, $bounds.Right - $bounds.Left)
    $height = [Math]::Max(200, $bounds.Bottom - $bounds.Top)
    [void][Win32.Native]::SetWindowPos($handle, [IntPtr]::Zero, 0, 0, $width + 1, $height, 0x0006)
    [void][Win32.Native]::SetWindowPos($handle, [IntPtr]::Zero, 0, 0, $width, $height, 0x0006)
    [void][Win32.Native]::SetForegroundWindow($handle)
    Log ("foreground matches=" + ([Win32.Native]::GetForegroundWindow() -eq $handle))
    Log 'restored'
    return
  }
  $process = Get-Process 'DeepSeek Harness' -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($process -and $process.Path) {
    Log 'starting exe (process)'
    Start-Process -FilePath $process.Path
    return
  }
  if (Test-Path $exeFallback) {
    Log 'starting exe (fallback)'
    Start-Process -FilePath $exeFallback
  }
}

function Find-DshHandle {
  $script:foundHandle = [IntPtr]::Zero
  $script:foundArea = 0
  $script:targetPids = @(Get-Process 'DeepSeek Harness' -ErrorAction SilentlyContinue | ForEach-Object { [uint32]$_.Id })
  if ($script:targetPids.Count -eq 0) { return $script:foundHandle }
  $callback = [Win32.Native+EnumProc]{
    param($hWnd, $lParam)
    $ownerPid = 0
    [void][Win32.Native]::GetWindowThreadProcessId($hWnd, [ref]$ownerPid)
    if ($script:targetPids -contains $ownerPid) {
      $title = New-Object System.Text.StringBuilder 256
      [void][Win32.Native]::GetWindowText($hWnd, $title, 256)
      if ($title.Length -gt 0 -and $title.ToString() -like '*DeepSeek Harness*') {
        $placement = New-Object Win32.Native+WINDOWPLACEMENT
        $placement.length = [System.Runtime.InteropServices.Marshal]::SizeOf($placement)
        [void][Win32.Native]::GetWindowPlacement($hWnd, [ref]$placement)
        $rect = $placement.rcNormalPosition
        $area = [Math]::Abs(($rect.Right - $rect.Left) * ($rect.Bottom - $rect.Top))
        if ($area -ge $script:foundArea) {
          $script:foundArea = $area
          $script:foundHandle = $hWnd
        }
      }
    }
    return $true
  }
  [void][Win32.Native]::EnumWindows($callback, [IntPtr]::Zero)
  return $script:foundHandle
}

function Show-Toast([string]$title, [string]$text) {
  if (-not $script:toastWindow) {
    $toastXaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="DSH 消息" SizeToContent="WidthAndHeight"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="False" ShowActivated="False" ResizeMode="NoResize">
  <Border Background="#0F1A24" BorderBrush="#2A4A5F" BorderThickness="1" CornerRadius="12" Padding="12">
    <StackPanel Orientation="Horizontal">
      <Path x:Name="ToastFish" Width="20" Height="15" Stretch="Uniform" Fill="#7AA2FF" VerticalAlignment="Center"/>
      <StackPanel Margin="10,0,0,0">
        <TextBlock x:Name="ToastTitle" Foreground="#E8F1F8" FontSize="12" FontWeight="SemiBold"/>
        <TextBlock x:Name="ToastText" Foreground="#93A7B8" FontSize="10.5" Margin="0,2,0,0"/>
      </StackPanel>
    </StackPanel>
  </Border>
</Window>
'@
    $reader2 = New-Object System.Xml.XmlNodeReader ([xml]$toastXaml)
    $script:toastWindow = [Windows.Markup.XamlReader]::Load($reader2)
    $toastFish = $script:toastWindow.FindName('ToastFish')
    if ($bellFish -and $bellFish.Data -and $toastFish) { $toastFish.Data = $bellFish.Data }
    $script:toastTimer = New-Object System.Windows.Threading.DispatcherTimer
    $script:toastTimer.Interval = [TimeSpan]::FromSeconds(4)
    $script:toastTimer.Add_Tick({
      $script:toastTimer.Stop()
      if ($script:toastWindow) { $script:toastWindow.Hide() }
    })
  }
  $script:toastWindow.FindName('ToastTitle').Text = $title
  $script:toastWindow.FindName('ToastText').Text = $text
  $script:toastWindow.Show()
  $area = [System.Windows.SystemParameters]::WorkArea
  $script:toastWindow.Left = $area.Right - $script:toastWindow.ActualWidth - 18
  $script:toastWindow.Top = $area.Bottom - $script:toastWindow.ActualHeight - 78
  $script:toastTimer.Stop()
  $script:toastTimer.Start()
}

$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="DSH 消息盒子" SizeToContent="WidthAndHeight"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="False" ResizeMode="NoResize">
  <StackPanel HorizontalAlignment="Right">
    <Border x:Name="Panel" Width="300" Visibility="Collapsed" CornerRadius="14"
            Background="#0F1A24" BorderBrush="#2A4A5F" BorderThickness="1" Margin="0,0,0,8">
      <StackPanel>
        <Grid x:Name="PanelHeader" Height="38" Background="Transparent">
          <Path x:Name="PanelFish" Width="18" Height="13" Stretch="Uniform" Fill="#7AA2FF"
                Margin="12,0,0,0" VerticalAlignment="Center" HorizontalAlignment="Left"/>
          <TextBlock Text="消息盒子" Foreground="#E8F1F8" FontSize="12.5" FontWeight="SemiBold"
                     Margin="40,0,0,0" VerticalAlignment="Center"/>
          <TextBlock x:Name="PanelCount" Foreground="#FF7A8A" FontSize="11"
                     HorizontalAlignment="Right" Margin="0,0,70,0" VerticalAlignment="Center"/>
          <Button x:Name="PanelClose" Content="×" Width="24" Height="24" HorizontalAlignment="Right"
                  Margin="0,0,10,0" Background="Transparent" Foreground="#93A7B8"
                  BorderThickness="0" FontSize="15" Cursor="Hand"/>
        </Grid>
        <StackPanel x:Name="ItemsPanel" Margin="8,0,8,8"/>
      </StackPanel>
    </Border>
    <Grid x:Name="Bell" Width="44" Height="44" HorizontalAlignment="Right" Cursor="Hand" Background="Transparent">
      <Ellipse Width="44" Height="44" Fill="#0F1A24" Stroke="#2A4A5F" StrokeThickness="1"/>
      <Path x:Name="BellFish" Width="23" Height="17" Stretch="Uniform" Fill="#7AA2FF"
            HorizontalAlignment="Center" VerticalAlignment="Center"/>
      <Border x:Name="Badge" Visibility="Collapsed" HorizontalAlignment="Right" VerticalAlignment="Top"
              Margin="0,-3,-3,0" Background="#FF5D73" CornerRadius="9" MinWidth="18" Height="18">
        <TextBlock x:Name="BadgeText" Foreground="White" FontSize="10.5" Margin="4,0,4,0"
                   HorizontalAlignment="Center" VerticalAlignment="Center"/>
      </Border>
    </Grid>
  </StackPanel>
</Window>
'@

$reader = New-Object System.Xml.XmlNodeReader ([xml]$xaml)
$window = [Windows.Markup.XamlReader]::Load($reader)
$panel = $window.FindName('Panel')
$panelFish = $window.FindName('PanelFish')
$bellFish = $window.FindName('BellFish')
$bell = $window.FindName('Bell')
$badge = $window.FindName('Badge')
$badgeText = $window.FindName('BadgeText')
$panelCount = $window.FindName('PanelCount')
$panelClose = $window.FindName('PanelClose')
$itemsPanel = $window.FindName('ItemsPanel')

$whaleFile = Join-Path $PSScriptRoot 'whale.svg'
if (Test-Path $whaleFile) {
  try {
    $svgText = Get-Content $whaleFile -Raw
    $match = [regex]::Match($svgText, '<g[^>]*>\s*<path d="([^"]+)"')
    if ($match.Success) {
      $geometry = [System.Windows.Media.Geometry]::Parse($match.Groups[1].Value)
      $panelFish.Data = $geometry
      $bellFish.Data = $geometry
    }
  } catch {}
}

function Save-Position {
  try {
    @{ right = $script:anchor.right; bottom = $script:anchor.bottom } |
      ConvertTo-Json -Compress |
      Set-Content -Path $positionPath -Encoding UTF8
  } catch {}
}

function Reposition {
  $area = [System.Windows.SystemParameters]::WorkArea
  $right = [Math]::Min([Math]::Max($script:anchor.right, $area.Left + 80), $area.Right)
  $bottom = [Math]::Min([Math]::Max($script:anchor.bottom, $area.Top + 80), $area.Bottom)
  $script:anchor.right = $right
  $script:anchor.bottom = $bottom
  $window.Left = $right - $window.ActualWidth
  $window.Top = $bottom - $window.ActualHeight
}

$window.Add_SizeChanged({ Reposition })

$script:widgetHwnd = [IntPtr]::Zero
$script:panelArmed = $false

$panelWatch = New-Object System.Windows.Threading.DispatcherTimer
$panelWatch.Interval = [TimeSpan]::FromMilliseconds(250)
$panelWatch.Add_Tick({
  if ($panel.Visibility -ne 'Visible') { $panelWatch.Stop(); return }
  if ($script:widgetHwnd -eq [IntPtr]::Zero) {
    $helper = New-Object System.Windows.Interop.WindowInteropHelper($window)
    $script:widgetHwnd = $helper.Handle
  }
  $foreground = [Win32.Native]::GetForegroundWindow()
  if ($foreground -eq $script:widgetHwnd) {
    $script:panelArmed = $true
    return
  }
  if ($script:panelArmed) {
    $script:panelArmed = $false
    $panel.Visibility = 'Collapsed'
    $panelWatch.Stop()
    Reposition
  }
})

function Close-Panel {
  $panel.Visibility = 'Collapsed'
  $panelWatch.Stop()
  $script:panelArmed = $false
  Reposition
}

function Open-Panel {
  $panel.Visibility = 'Visible'
  Reposition
  $script:panelArmed = $false
  $panelWatch.Start()
  try { [void]$window.Activate() } catch {}
  $helper = New-Object System.Windows.Interop.WindowInteropHelper($window)
  $script:widgetHwnd = $helper.Handle
}

$clickTimer = New-Object System.Windows.Threading.DispatcherTimer
$clickTimer.Interval = [TimeSpan]::FromMilliseconds(260)
$clickTimer.Add_Tick({
  $clickTimer.Stop()
  if ($panel.Visibility -ne 'Visible') { Open-Panel }
})

$window.Add_Deactivated({
  if ($panel.Visibility -eq 'Visible') { Close-Panel }
})

$script:pressPoint = $null
$script:suppressClick = $false
$script:lastClickAt = $null
$script:lastClickPoint = $null
$script:doubleClickMs = [System.Windows.Forms.SystemInformation]::DoubleClickTime
$bell.Add_MouseLeftButtonDown({
  $position = $_.GetPosition($bell)
  $now = Get-Date
  $isDouble = $false
  if ($script:lastClickAt -and (($now - $script:lastClickAt).TotalMilliseconds -lt $script:doubleClickMs)) {
    if (([Math]::Abs($position.X - $script:lastClickPoint.X) -lt 8) -and ([Math]::Abs($position.Y - $script:lastClickPoint.Y) -lt 8)) {
      $isDouble = $true
    }
  }
  if ($_.ClickCount -eq 2) { $isDouble = $true }
  if ($isDouble) {
    $script:lastClickAt = $null
    $script:suppressClick = $true
    $script:pressPoint = $null
    $clickTimer.Stop()
    [void]$bell.ReleaseMouseCapture()
    if ($panel.Visibility -eq 'Visible') { Close-Panel }
    Log 'double-click'
    Show-Dsh
    return
  }
  $script:lastClickAt = $now
  $script:lastClickPoint = $position
  $script:pressPoint = $position
  $script:suppressClick = $false
  [void]$bell.CaptureMouse()
})
$bell.Add_MouseMove({
  if ($null -eq $script:pressPoint) { return }
  if ($_.LeftButton -ne [System.Windows.Input.MouseButtonState]::Pressed) { return }
  $point = $_.GetPosition($bell)
  if (([Math]::Abs($point.X - $script:pressPoint.X) + [Math]::Abs($point.Y - $script:pressPoint.Y)) -gt 4) {
    $script:suppressClick = $true
    [void]$bell.ReleaseMouseCapture()
    try { $window.DragMove() } catch {}
    $script:anchor.right = $window.Left + $window.ActualWidth
    $script:anchor.bottom = $window.Top + $window.ActualHeight
    Save-Position
    Reposition
    $script:pressPoint = $null
    $script:lastClickAt = $null
  }
})
$bell.Add_MouseLeftButtonUp({
  [void]$bell.ReleaseMouseCapture()
  $script:pressPoint = $null
  if ($script:suppressClick) { $script:suppressClick = $false; $clickTimer.Stop(); return }
  if ($panel.Visibility -eq 'Visible') {
    Close-Panel
  } else {
    $clickTimer.Stop()
    $clickTimer.Start()
  }
})
$panelClose.Add_Click({ Close-Panel })

function Add-Row($item) {
  $border = New-Object System.Windows.Controls.Border
  $border.Background = Brush '#15242F'
  $border.CornerRadius = New-Object System.Windows.CornerRadius 8
  $border.Padding = New-Object System.Windows.Thickness 9
  $border.Margin = New-Object System.Windows.Thickness 0,6,0,0
  $border.Cursor = [System.Windows.Input.Cursors]::Hand

  $stack = New-Object System.Windows.Controls.StackPanel

  $label = New-Object System.Windows.Controls.TextBlock
  $label.Text = if ($item.label) { [string]$item.label } else { '会话' }
  $label.Foreground = Brush '#E8F1F8'
  $label.FontSize = 12
  $label.FontWeight = [System.Windows.FontWeights]::SemiBold
  [void]$stack.Children.Add($label)

  $meta = New-Object System.Windows.Controls.TextBlock
  if ($item.kind -eq 'approval') {
    $meta.Text = '等待审批 · ' + [string]$item.tool
  } else {
    $meta.Text = '对话已完成'
  }
  $meta.Foreground = Brush '#93A7B8'
  $meta.FontSize = 10.5
  $meta.Margin = New-Object System.Windows.Thickness 0,2,0,0
  [void]$stack.Children.Add($meta)

  if ($item.kind -eq 'approval') {
    $opLine = New-Object System.Windows.Controls.TextBlock
    $opLine.Text = if ($item.op) { '操作：' + [string]$item.op } else { '等待你确认' }
    $opLine.Foreground = Brush '#CFE6F4'
    $opLine.FontSize = 10.5
    $opLine.TextWrapping = [System.Windows.TextWrapping]::Wrap
    $opLine.Margin = New-Object System.Windows.Thickness 0,3,0,0
    [void]$stack.Children.Add($opLine)

    if ($item.detail) {
      $detail = New-Object System.Windows.Controls.TextBlock
      $detail.Text = [string]$item.detail
      $detail.Foreground = Brush '#E8F1F8'
      $detail.FontFamily = New-Object System.Windows.Media.FontFamily 'Consolas'
      $detail.FontSize = 9.5
      $detail.TextWrapping = [System.Windows.TextWrapping]::Wrap
      $detail.Margin = New-Object System.Windows.Thickness 0,3,0,0
      $detail.Padding = New-Object System.Windows.Thickness 6,4,6,4
      $detail.Background = Brush '#0C1620'
      [void]$stack.Children.Add($detail)
    }

    $noteText = ''
    if ($item.note) { $noteText = [string]$item.note }
    elseif ($item.displayReason) { $noteText = [string]$item.displayReason }
    if ($noteText -ne '') {
      $note = New-Object System.Windows.Controls.TextBlock
      $note.Text = '说明：' + $noteText
      $note.Foreground = Brush '#7E97A8'
      $note.FontSize = 10
      $note.TextWrapping = [System.Windows.TextWrapping]::Wrap
      $note.Margin = New-Object System.Windows.Thickness 0,3,0,0
      [void]$stack.Children.Add($note)
    }
  }

  $border.Child = $stack
  $itemId = [string]$item.id
  $border.Add_MouseLeftButtonUp({
    $dismissed[$itemId] = $true
    Save-Dismissed
    Close-Panel
    Refresh-Items
    Show-Dsh
  }.GetNewClosure())
  [void]$itemsPanel.Children.Add($border)
}

function Refresh-Items {
  $items = @()
  $liveIds = @{}
  if (Test-Path $dataPath) {
    try {
      $raw = Get-Content $dataPath -Raw -ErrorAction Stop
      $parsed = $raw | ConvertFrom-Json
      foreach ($item in @($parsed.items)) {
        if (-not $item) { continue }
        $liveIds[[string]$item.id] = $true
        if (-not $dismissed.ContainsKey([string]$item.id)) { $items += $item }
      }
    } catch {}
  }

  $newItems = @()
  foreach ($item in $items) {
    $id = [string]$item.id
    if (-not $known.ContainsKey($id)) {
      $known[$id] = $true
      $newItems += $item
    }
  }

  $stale = @($dismissed.Keys | Where-Object { -not $liveIds.ContainsKey($_) })
  if ($stale.Count -gt 0) {
    foreach ($id in $stale) { $dismissed.Remove($id) }
    Save-Dismissed
  }

  $itemsPanel.Children.Clear()
  if ($items.Count -gt 0) {
    $badge.Visibility = 'Visible'
    $badgeText.Text = if ($items.Count -gt 9) { '9+' } else { [string]$items.Count }
    $panelCount.Text = [string]$items.Count
  } else {
    $badge.Visibility = 'Collapsed'
    $panelCount.Text = ''
  }

  if ($items.Count -eq 0) {
    $empty = New-Object System.Windows.Controls.TextBlock
    $empty.Text = '暂时没有新消息'
    $empty.Foreground = Brush '#7E97A8'
    $empty.FontSize = 11
    $empty.Margin = New-Object System.Windows.Thickness 4,10,0,10
    [void]$itemsPanel.Children.Add($empty)
  } else {
    foreach ($item in $items) { Add-Row $item }
  }

  if ($newItems.Count -gt 0 -and -not (Test-DshVisible)) {
    $first = $newItems[0]
    $title = if ($first.kind -eq 'approval') { '等待审批' } else { '对话已完成' }
    $text = if ($first.label) { [string]$first.label } else { 'DSH' }
    if ($first.kind -eq 'approval' -and $first.tool) { $text = $text + ' · ' + [string]$first.tool }
    Show-Toast $title $text
  }
}

function Sync-Visibility {
  $shouldShow = -not (Test-DshVisible)
  if ($shouldShow -and -not $window.IsVisible) {
    $window.Show()
    Reposition
    Log 'window shown'
  } elseif (-not $shouldShow -and $window.IsVisible) {
    Close-Panel
    $window.Hide()
    Log 'window hidden'
  }
}

$script:missingTicks = 0
$script:noDshTicks = 0
$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromSeconds(2)
$timer.Add_Tick({
  if (Test-Path $dataPath) { $script:missingTicks = 0 } else { $script:missingTicks++ }
  if (-not (Get-Process 'DeepSeek Harness' -ErrorAction SilentlyContinue)) { $script:noDshTicks++ } else { $script:noDshTicks = 0 }
  if ($script:missingTicks -ge 8 -or $script:noDshTicks -ge 5) {
    $timer.Stop()
    $window.Close()
    return
  }
  Refresh-Items
  Sync-Visibility
})
$timer.Start()

$window.Add_Closed({
  $timer.Stop()
  if ($script:toastWindow) { $script:toastWindow.Close() }
  [System.Windows.Threading.Dispatcher]::CurrentDispatcher.InvokeShutdown()
})

Refresh-Items
if (-not (Test-DshVisible)) { $window.Show() }
[System.Windows.Threading.Dispatcher]::Run()
