from mangum import Mangum
from app.main import app

# Wrap FastAPI app with Mangum for AWS Lambda
handler = Mangum(app, lifespan="off")
