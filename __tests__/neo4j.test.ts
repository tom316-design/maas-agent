// Mock neo4j-driver before importing the module
const mockDriver = {
  verifyConnectivity: jest.fn(),
  close: jest.fn().mockResolvedValue(undefined),
  session: jest.fn(),
};

jest.mock('neo4j-driver', () => ({
  __esModule: true,
  default: {
    driver: jest.fn().mockReturnValue(mockDriver),
    auth: {
      basic: jest.fn().mockReturnValue({ scheme: 'basic' }),
    },
  },
}));

import { neo4jDriver, verifyConnectivity, closeDriver } from '../neo4j';

describe('neo4j module', () => {
  beforeEach(() => {
    mockDriver.verifyConnectivity.mockReset();
    mockDriver.close.mockReset().mockResolvedValue(undefined);
  });

  describe('neo4jDriver', () => {
    it('should export a driver instance', () => {
      expect(neo4jDriver).toBeDefined();
      expect(neo4jDriver).toBe(mockDriver);
    });
  });

  describe('verifyConnectivity', () => {
    it('should return true when connection succeeds', async () => {
      mockDriver.verifyConnectivity.mockResolvedValue(undefined);
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const result = await verifyConnectivity();

      expect(result).toBe(true);
      expect(mockDriver.verifyConnectivity).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('should log success message when connection succeeds', async () => {
      mockDriver.verifyConnectivity.mockResolvedValue(undefined);
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await verifyConnectivity();

      expect(consoleSpy).toHaveBeenCalledWith('Neo4j 连接成功');
      consoleSpy.mockRestore();
    });

    it('should return false when connection fails', async () => {
      mockDriver.verifyConnectivity.mockRejectedValue(new Error('Connection refused'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await verifyConnectivity();

      expect(result).toBe(false);
      consoleSpy.mockRestore();
    });

    it('should log error when connection fails', async () => {
      const error = new Error('Connection refused');
      mockDriver.verifyConnectivity.mockRejectedValue(error);
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await verifyConnectivity();

      expect(consoleSpy).toHaveBeenCalledWith('Neo4j 连接失败:', error);
      consoleSpy.mockRestore();
    });
  });

  describe('closeDriver', () => {
    it('should close the neo4j driver', async () => {
      mockDriver.close.mockResolvedValue(undefined);

      await closeDriver();

      expect(mockDriver.close).toHaveBeenCalled();
    });
  });
});
