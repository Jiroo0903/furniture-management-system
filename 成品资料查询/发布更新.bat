@echo off
echo ========================================
echo 成品产品资料查询 - 发布新版本
echo ========================================
echo.
echo 请确保已运行: npm run build:win
echo.
echo 将要复制以下文件到更新目录:
dir /b dist\*.exe 2>nul
dir /b dist\latest.yml 2>nul
echo.
set /p confirm="确认发布? (y/n): "
if /i "%confirm%" neq "y" exit /b
if not exist "updates" mkdir updates
copy /y "dist\latest.yml" "updates\latest.yml"
copy /y "dist\*.exe" "updates\"
echo.
echo 发布完成! 文件已复制到 updates 目录
echo 用户下次打开程序时将收到更新通知
pause
