#!/bin/bash

# Service A Backend Setup Script
# This script sets up the local development environment

set -e  # Exit on error

echo "🚀 Setting up TaskFlow Service A Backend..."
echo ""

# Check if Python 3 is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.11 or higher."
    exit 1
fi

# Check Python version
PYTHON_VERSION=$(python3 --version | cut -d' ' -f2 | cut -d'.' -f1,2)
echo "✓ Found Python $PYTHON_VERSION"

# Create virtual environment
echo ""
echo "📦 Creating virtual environment..."
if [ -d "venv" ]; then
    echo "⚠️  Virtual environment already exists. Removing old one..."
    rm -rf venv
fi

python3 -m venv venv
echo "✓ Virtual environment created"

# Activate virtual environment
echo ""
echo "🔧 Activating virtual environment..."
source venv/bin/activate
echo "✓ Virtual environment activated"

# Upgrade pip
echo ""
echo "⬆️  Upgrading pip..."
pip install --upgrade pip

# Install dependencies
echo ""
echo "📥 Installing dependencies..."
pip install -r requirements.txt
echo "✓ Dependencies installed"

# Create .env file if it doesn't exist
echo ""
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✓ .env file created"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env file with your configuration:"
    echo "   - Database credentials"
    echo "   - AWS Cognito User Pool ID"
    echo "   - S3 bucket name"
    echo ""
else
    echo "✓ .env file already exists"
fi

# Check if PostgreSQL is running
echo ""
echo "🔍 Checking PostgreSQL..."
if command -v pg_isready &> /dev/null; then
    if pg_isready -q; then
        echo "✓ PostgreSQL is running"
    else
        echo "⚠️  PostgreSQL is not running"
        echo "   Start it with: brew services start postgresql@15"
        echo "   Or use Docker: docker run -d -p 5432:5432 --name taskflow-postgres -e POSTGRES_DB=taskflow -e POSTGRES_USER=taskflow_admin -e POSTGRES_PASSWORD=password postgres:15"
    fi
else
    echo "⚠️  PostgreSQL not found. You'll need to install it or use Docker."
    echo "   Install: brew install postgresql@15"
    echo "   Or Docker: docker run -d -p 5432:5432 --name taskflow-postgres -e POSTGRES_DB=taskflow -e POSTGRES_USER=taskflow_admin -e POSTGRES_PASSWORD=password postgres:15"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit .env file with your configuration"
echo "2. Activate virtual environment: source venv/bin/activate"
echo "3. Run migrations: alembic upgrade head"
echo "4. Start server: uvicorn app.main:app --reload"
echo ""
echo "📚 See README.md for more details"
