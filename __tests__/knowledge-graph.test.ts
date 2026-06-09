import { KnowledgeGraphService, NetworkEntity, NetworkRelation } from '../knowledge-graph';

// Mock the neo4j module
jest.mock('../neo4j', () => ({
  neo4jDriver: {
    session: jest.fn(),
  },
}));

import { neo4jDriver } from '../neo4j';

describe('KnowledgeGraphService', () => {
  let service: KnowledgeGraphService;
  let mockSession: any;
  let mockTx: any;

  beforeEach(() => {
    service = new KnowledgeGraphService();
    mockTx = {
      run: jest.fn(),
    };
    mockSession = {
      writeTransaction: jest.fn((fn: any) => fn(mockTx)),
      readTransaction: jest.fn((fn: any) => fn(mockTx)),
      close: jest.fn().mockResolvedValue(undefined),
    };
    (neo4jDriver.session as jest.Mock).mockReturnValue(mockSession);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createEntity', () => {
    it('should create an entity and return formatted result', async () => {
      const entity: NetworkEntity = {
        label: 'Device',
        type: 'router',
        properties: {
          name: 'Router-01',
          description: 'Core router',
        },
      };

      mockTx.run.mockResolvedValue({
        records: [{
          get: () => ({
            identity: { toString: () => '123' },
            properties: { name: 'Router-01', description: 'Core router' },
          }),
        }],
      });

      const result = await service.createEntity(entity);

      expect(result.id).toBe('123');
      expect(result.label).toBe('Device');
      expect(result.type).toBe('router');
      expect(result.name).toBe('Router-01');
      expect(mockSession.close).toHaveBeenCalled();
    });

    it('should set createdAt if not provided', async () => {
      const entity: NetworkEntity = {
        label: 'Fault',
        type: 'alarm',
        properties: { name: 'Alarm-01' },
      };

      mockTx.run.mockResolvedValue({
        records: [{
          get: () => ({
            identity: { toString: () => '456' },
            properties: { name: 'Alarm-01' },
          }),
        }],
      });

      await service.createEntity(entity);

      expect(entity.properties.createdAt).toBeInstanceOf(Date);
      expect(entity.properties.updatedAt).toBeInstanceOf(Date);
    });

    it('should not overwrite existing createdAt', async () => {
      const existingDate = new Date('2023-01-01');
      const entity: NetworkEntity = {
        label: 'Device',
        type: 'switch',
        properties: { name: 'Switch-01', createdAt: existingDate },
      };

      mockTx.run.mockResolvedValue({
        records: [{
          get: () => ({
            identity: { toString: () => '789' },
            properties: { name: 'Switch-01' },
          }),
        }],
      });

      await service.createEntity(entity);

      expect(entity.properties.createdAt).toBe(existingDate);
    });

    it('should close the session even if an error occurs', async () => {
      const entity: NetworkEntity = {
        label: 'Device',
        type: 'router',
        properties: { name: 'Error-Device' },
      };

      mockTx.run.mockRejectedValue(new Error('DB error'));

      await expect(service.createEntity(entity)).rejects.toThrow('DB error');
      expect(mockSession.close).toHaveBeenCalled();
    });
  });

  describe('createRelation', () => {
    it('should create a relation and return formatted result', async () => {
      const relation: NetworkRelation = {
        type: 'CAUSED_BY',
        startNode: '1',
        endNode: '2',
        properties: { weight: 0.8 },
      };

      mockTx.run.mockResolvedValue({
        records: [{
          get: (key: string) => {
            if (key === 'r') return { identity: { toString: () => '100' }, type: 'CAUSED_BY', properties: { weight: 0.8 } };
            if (key === 'start') return { identity: { toString: () => '1' } };
            if (key === 'end') return { identity: { toString: () => '2' } };
          },
        }],
      });

      const result = await service.createRelation(relation);

      expect(result.id).toBe('100');
      expect(result.type).toBe('CAUSED_BY');
      expect(result.source).toBe('1');
      expect(result.target).toBe('2');
      expect(result.properties.weight).toBe(0.8);
      expect(mockSession.close).toHaveBeenCalled();
    });

    it('should set timestamp if not provided', async () => {
      const relation: NetworkRelation = {
        type: 'CONTAINS',
        startNode: '3',
        endNode: '4',
        properties: {},
      };

      mockTx.run.mockResolvedValue({
        records: [{
          get: (key: string) => {
            if (key === 'r') return { identity: { toString: () => '200' }, type: 'CONTAINS', properties: {} };
            if (key === 'start') return { identity: { toString: () => '3' } };
            if (key === 'end') return { identity: { toString: () => '4' } };
          },
        }],
      });

      await service.createRelation(relation);

      expect(relation.properties.timestamp).toBeInstanceOf(Date);
    });

    it('should close the session even on error', async () => {
      const relation: NetworkRelation = {
        type: 'LINKS',
        startNode: '10',
        endNode: '20',
        properties: {},
      };

      mockTx.run.mockRejectedValue(new Error('Connection lost'));

      await expect(service.createRelation(relation)).rejects.toThrow('Connection lost');
      expect(mockSession.close).toHaveBeenCalled();
    });
  });

  describe('queryRelatedEntities', () => {
    it('should query related entities with default depth', async () => {
      mockTx.run.mockResolvedValue({ records: [] });

      const result = await service.queryRelatedEntities('5');

      expect(mockTx.run).toHaveBeenCalled();
      const callArgs = mockTx.run.mock.calls[0];
      expect(callArgs[0]).toContain('*1..2');
      expect(callArgs[1]).toEqual({ entityId: '5' });
      expect(result).toEqual({ nodes: [], edges: [] });
      expect(mockSession.close).toHaveBeenCalled();
    });

    it('should use custom depth', async () => {
      mockTx.run.mockResolvedValue({ records: [] });

      await service.queryRelatedEntities('5', 4);

      const callArgs = mockTx.run.mock.calls[0];
      expect(callArgs[0]).toContain('*1..4');
    });

    it('should process path results correctly', async () => {
      const mockRecords = [{
        get: () => ({
          segments: [{
            start: {
              identity: { toString: () => 'n1' },
              properties: { name: 'Node1' },
              labels: ['Device'],
            },
            end: {
              identity: { toString: () => 'n2' },
              properties: { name: 'Node2' },
              labels: ['Fault'],
            },
            relationship: {
              identity: { toString: () => 'r1' },
              type: 'CAUSED_BY',
              properties: { weight: 1 },
            },
          }],
        }),
      }];

      mockTx.run.mockResolvedValue({ records: mockRecords });

      const result = await service.queryRelatedEntities('n1');

      expect(result.nodes).toHaveLength(2);
      expect(result.edges).toHaveLength(1);
      expect(result.nodes[0].id).toBe('n1');
      expect(result.nodes[0].label).toBe('Device');
      expect(result.nodes[1].id).toBe('n2');
      expect(result.edges[0].type).toBe('CAUSED_BY');
      expect(result.edges[0].source).toBe('n1');
      expect(result.edges[0].target).toBe('n2');
    });
  });

  describe('analyzeFaultPath', () => {
    it('should query fault path and return graph data', async () => {
      mockTx.run.mockResolvedValue({ records: [] });

      const result = await service.analyzeFaultPath('fault-001');

      expect(mockTx.run).toHaveBeenCalled();
      const callArgs = mockTx.run.mock.calls[0];
      expect(callArgs[1]).toEqual({ faultId: 'fault-001' });
      expect(result).toEqual({ nodes: [], edges: [] });
      expect(mockSession.close).toHaveBeenCalled();
    });
  });

  describe('searchEntities', () => {
    it('should search entities by keyword', async () => {
      mockTx.run.mockResolvedValue({
        records: [
          {
            get: () => ({
              identity: { toString: () => 'e1' },
              properties: { name: 'Router-A', description: 'Main router' },
              labels: ['Device'],
            }),
          },
          {
            get: () => ({
              identity: { toString: () => 'e2' },
              properties: { name: 'Router-B', description: 'Backup router' },
              labels: ['Device'],
            }),
          },
        ],
      });

      const result = await service.searchEntities('Router');

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('e1');
      expect(result[0].name).toBe('Router-A');
      expect(result[0].labels).toEqual(['Device']);
      expect(result[1].id).toBe('e2');
      expect(mockSession.close).toHaveBeenCalled();
    });

    it('should return empty array when no matches', async () => {
      mockTx.run.mockResolvedValue({ records: [] });

      const result = await service.searchEntities('nonexistent');

      expect(result).toEqual([]);
    });
  });
});
