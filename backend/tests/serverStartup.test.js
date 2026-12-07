jest.mock('../src/configs/db', () => jest.fn());
jest.mock('../src/jobs/queue', () => ({ initQueues: jest.fn() }));
jest.mock('../src/socket/socketHandler', () => ({ initSocket: jest.fn() }));

const connectDB = require('../src/configs/db');
const { server, startServer } = require('../server');

describe('server startup', () => {
  afterAll(async () => {
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('does not listen when the database connection fails', async () => {
    const connectionError = new Error('database connection failed');
    connectDB.mockRejectedValue(connectionError);

    await expect(startServer()).rejects.toBe(connectionError);
    expect(server.listening).toBe(false);
  });
});
