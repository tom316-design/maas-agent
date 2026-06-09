import { CorpusService, Corpus, FaultCase, Device } from '../corpus-service';

describe('CorpusService', () => {
  let service: CorpusService;

  beforeEach(() => {
    service = new CorpusService();
  });

  describe('addCorpus', () => {
    it('should add a corpus item with generated id and timestamps', async () => {
      const corpus: Corpus = {
        type: 'log',
        content: 'test log content',
        source: 'test-source',
        metadata: {
          timestamp: new Date('2024-01-01'),
          tags: ['test'],
        },
      };

      const result = await service.addCorpus(corpus);

      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
      expect(result.content).toBe('test log content');
      expect(result.type).toBe('log');
      expect(result.source).toBe('test-source');
    });
  });

  describe('bulkAddCorpus', () => {
    it('should add multiple corpus items at once', async () => {
      const items: Corpus[] = [
        {
          type: 'log',
          content: 'log 1',
          source: 'source-1',
          metadata: { timestamp: new Date(), tags: ['a'] },
        },
        {
          type: 'fault',
          content: 'fault 1',
          source: 'source-2',
          metadata: { timestamp: new Date(), tags: ['b'] },
        },
      ];

      const result = await service.bulkAddCorpus(items);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBeDefined();
      expect(result[1].id).toBeDefined();
      expect(result[0].id).not.toBe(result[1].id);
      expect(result[0].content).toBe('log 1');
      expect(result[1].content).toBe('fault 1');
    });

    it('should assign the same createdAt timestamp to all items in a batch', async () => {
      const items: Corpus[] = [
        {
          type: 'log',
          content: 'log 1',
          source: 's1',
          metadata: { timestamp: new Date(), tags: [] },
        },
        {
          type: 'log',
          content: 'log 2',
          source: 's2',
          metadata: { timestamp: new Date(), tags: [] },
        },
      ];

      const result = await service.bulkAddCorpus(items);

      expect(result[0].createdAt).toEqual(result[1].createdAt);
    });
  });

  describe('getCorpusList', () => {
    beforeEach(async () => {
      const items: Corpus[] = [
        { type: 'log', content: 'log1', source: 's1', metadata: { timestamp: new Date(), tags: [] } },
        { type: 'fault', content: 'fault1', source: 's2', metadata: { timestamp: new Date(), tags: [] } },
        { type: 'log', content: 'log2', source: 's3', metadata: { timestamp: new Date(), tags: [] } },
        { type: 'kpi', content: 'kpi1', source: 's4', metadata: { timestamp: new Date(), tags: [] } },
      ];
      await service.bulkAddCorpus(items);
    });

    it('should return all items when no type filter is specified', async () => {
      const result = await service.getCorpusList();
      expect(result).toHaveLength(4);
    });

    it('should filter by type', async () => {
      const result = await service.getCorpusList('log');
      expect(result).toHaveLength(2);
      expect(result.every(item => item.type === 'log')).toBe(true);
    });

    it('should respect limit parameter', async () => {
      const result = await service.getCorpusList(undefined, 2);
      expect(result).toHaveLength(2);
    });

    it('should respect offset parameter', async () => {
      const result = await service.getCorpusList(undefined, 20, 2);
      expect(result).toHaveLength(2);
    });

    it('should return empty array when offset exceeds total', async () => {
      const result = await service.getCorpusList(undefined, 20, 100);
      expect(result).toHaveLength(0);
    });
  });

  describe('addFaultCase', () => {
    it('should add a fault case with generated id and timestamps', async () => {
      const faultCase: FaultCase = {
        title: 'Test Fault',
        type: 'network',
        description: 'Network connectivity issue',
        symptoms: ['packet loss', 'high latency'],
        solution: 'Restart router',
        severity: 3,
        deviceIds: ['dev-1'],
        logIds: ['log-1'],
        status: 'open',
      };

      const result = await service.addFaultCase(faultCase);

      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
      expect(result.title).toBe('Test Fault');
      expect(result.status).toBe('open');
      expect(result.severity).toBe(3);
    });
  });

  describe('getFaultCases', () => {
    beforeEach(async () => {
      const cases: FaultCase[] = [
        { title: 'F1', type: 'net', description: 'd1', symptoms: [], solution: 's1', severity: 1, deviceIds: [], logIds: [], status: 'open' },
        { title: 'F2', type: 'hw', description: 'd2', symptoms: [], solution: 's2', severity: 2, deviceIds: [], logIds: [], status: 'closed' },
        { title: 'F3', type: 'sw', description: 'd3', symptoms: [], solution: 's3', severity: 3, deviceIds: [], logIds: [], status: 'open' },
      ];
      for (const c of cases) {
        await service.addFaultCase(c);
      }
    });

    it('should return all fault cases when no status filter', async () => {
      const result = await service.getFaultCases();
      expect(result).toHaveLength(3);
    });

    it('should filter by status', async () => {
      const result = await service.getFaultCases('open');
      expect(result).toHaveLength(2);
      expect(result.every(item => item.status === 'open')).toBe(true);
    });

    it('should respect limit and offset', async () => {
      const result = await service.getFaultCases(undefined, 1, 1);
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('F2');
    });
  });

  describe('getFaultCaseById', () => {
    it('should return the fault case when found', async () => {
      const faultCase: FaultCase = {
        title: 'Find Me',
        type: 'net',
        description: 'desc',
        symptoms: [],
        solution: 'sol',
        severity: 1,
        deviceIds: [],
        logIds: [],
        status: 'open',
      };
      const added = await service.addFaultCase(faultCase);

      const result = await service.getFaultCaseById(added.id!);
      expect(result).not.toBeNull();
      expect(result!.title).toBe('Find Me');
    });

    it('should return null when not found', async () => {
      const result = await service.getFaultCaseById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('addDevice', () => {
    it('should add a device and return it', async () => {
      const device: Device = {
        id: 'dev-001',
        name: 'Router A',
        type: 'router',
        vendor: 'Huawei',
        model: 'NE40E',
        protocol: 'SNMP',
        location: { address: 'Guangzhou DC' },
        status: 'online',
        lastUpdated: new Date(),
      };

      const result = await service.addDevice(device);

      expect(result.id).toBe('dev-001');
      expect(result.name).toBe('Router A');
      expect(result.vendor).toBe('Huawei');
    });
  });

  describe('getDevices', () => {
    beforeEach(async () => {
      const devices: Device[] = [
        { id: 'd1', name: 'D1', type: 'router', vendor: 'Huawei', model: 'M1', protocol: 'SNMP', location: { address: 'A' }, status: 'online', lastUpdated: new Date() },
        { id: 'd2', name: 'D2', type: 'switch', vendor: 'ZTE', model: 'M2', protocol: 'NETCONF', location: { address: 'B' }, status: 'offline', lastUpdated: new Date() },
        { id: 'd3', name: 'D3', type: 'router', vendor: 'Huawei', model: 'M3', protocol: 'SNMP', location: { address: 'C' }, status: 'online', lastUpdated: new Date() },
        { id: 'd4', name: 'D4', type: 'firewall', vendor: 'Cisco', model: 'M4', protocol: 'SSH', location: { address: 'D' }, status: 'maintenance', lastUpdated: new Date() },
      ];
      for (const d of devices) {
        await service.addDevice(d);
      }
    });

    it('should return all devices when no filter', async () => {
      const result = await service.getDevices();
      expect(result).toHaveLength(4);
    });

    it('should filter by type', async () => {
      const result = await service.getDevices('router');
      expect(result).toHaveLength(2);
    });

    it('should filter by status', async () => {
      const result = await service.getDevices(undefined, 'online');
      expect(result).toHaveLength(2);
    });

    it('should filter by both type and status', async () => {
      const result = await service.getDevices('router', 'online');
      expect(result).toHaveLength(2);
    });

    it('should respect limit and offset', async () => {
      const result = await service.getDevices(undefined, undefined, 2, 1);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('d2');
    });
  });

  describe('processLogTemplate', () => {
    it('should detect and parse Huawei ALARM logs', async () => {
      const log = 'ALARM:NET001:Link down on interface GE0/0/1';
      const result = await service.processLogTemplate(log);

      expect(result.vendor).toBe('huawei');
      expect(result.template).toBe('ALARM:{code}:{message}');
      expect(result.params.code).toBeDefined();
      expect(result.params.message).toBeDefined();
      expect(result.original).toBe(log);
    });

    it('should detect and parse ZTE Warning logs', async () => {
      const log = 'Warning: Link flapping detected - WRN003';
      const result = await service.processLogTemplate(log);

      expect(result.vendor).toBe('zte');
      expect(result.template).toBe('Warning: {message} - {code}');
      expect(result.original).toBe(log);
    });

    it('should detect and parse ZTE Error logs', async () => {
      const log = 'Error 500: Internal module failure';
      const result = await service.processLogTemplate(log);

      expect(result.vendor).toBe('zte');
      expect(result.template).toBe('Error {code}: {message}');
      expect(result.original).toBe(log);
    });

    it('should use specified vendor when provided', async () => {
      const log = 'ALARM:HW001:Test alarm';
      const result = await service.processLogTemplate(log, 'huawei');

      expect(result.vendor).toBe('huawei');
    });

    it('should return null template for unrecognized logs', async () => {
      const log = 'some random log message without patterns';
      const result = await service.processLogTemplate(log);

      expect(result.vendor).toBe('unknown');
      expect(result.template).toBeNull();
      expect(result.params).toEqual({});
      expect(result.original).toBe(log);
    });

    it('should handle Huawei timestamp log format', async () => {
      const log = '2024-01-15 10:30:45 ERROR Connection timeout on port 8080';
      const result = await service.processLogTemplate(log, 'huawei');

      expect(result.vendor).toBe('huawei');
      expect(result.template).toBe('{timestamp} {level} {message}');
    });
  });
});
