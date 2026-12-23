FROM python:3.12-slim

WORKDIR /app

COPY src ./src
COPY eval ./eval
COPY tests ./tests
COPY run_demo.py ./run_demo.py

# Seed synthetic database & verify tests during image build
RUN python -m src.seed_data && python -m unittest discover -s tests -v

CMD ["python", "-m", "eval.run_benchmark"]
