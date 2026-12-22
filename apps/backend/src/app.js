import express from 'express';

const app = express();
app.use(express.json());

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MealRescue API is healthy',
    data: {
      status: 'ok',
      environment: process.env.NODE_ENV || 'development',
    },
  });
});

export default app;
