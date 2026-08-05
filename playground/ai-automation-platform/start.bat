@echo off
title AI Automation Platform
chcp 65001 >nul

echo.
echo  ==========================================
echo   AI Automation Platform
echo  ==========================================
echo.

:: Verificar se Node.js esta instalado
where node >nul 2>&1
if errorlevel 1 (
    echo  [ERRO] Node.js nao encontrado.
    echo  Instale em: https://nodejs.org
    pause
    exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set NODE_VER=%%v
echo  Node.js: %NODE_VER%

:: Entrar na pasta do projeto (relativo ao .bat)
cd /d "%~dp0"

:: Criar .env.local a partir do exemplo se nao existir
if not exist ".env.local" (
    echo.
    echo  [AVISO] Arquivo .env.local nao encontrado.
    echo  Criando a partir de .env.example...
    copy ".env.example" ".env.local" >nul
    echo  [OK] .env.local criado.
    echo.
    echo  ATENCAO: Configure suas chaves de API em .env.local
    echo           antes de usar OpenAI ou HuggingFace.
    echo.
)

:: Instalar dependencias se node_modules nao existir
if not exist "node_modules" (
    echo  [INFO] Instalando dependencias ^(primeira execucao^)...
    echo.
    call npm install
    if errorlevel 1 (
        echo.
        echo  [ERRO] Falha ao instalar dependencias.
        pause
        exit /b 1
    )
    echo.
    echo  [OK] Dependencias instaladas.
    echo.
)

echo  [INFO] Iniciando servidor de desenvolvimento...
echo.
echo  Acesse: http://localhost:3000
echo.
echo  Pressione Ctrl+C para parar o servidor.
echo.

call npm run dev

pause
