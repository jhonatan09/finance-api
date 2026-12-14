import { Test, TestingModule } from '@nestjs/testing';

import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';

describe('TransactionsController', () => {
  let controller: TransactionsController;

  let transactionsService: {
    create: jest.Mock;
    findAll: jest.Mock;
    getDashboard: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  const userId = 'user-123';
  const transactionId = 'transaction-123';

  const request = {
    user: {
      userId,
      email: 'teste@email.com',
    },
  } as never;

  beforeEach(async () => {
    transactionsService = {
      create: jest.fn(),
      findAll: jest.fn(),
      getDashboard: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionsController],
      providers: [
        {
          provide: TransactionsService,
          useValue: transactionsService,
        },
      ],
    }).compile();

    controller = module.get<TransactionsController>(TransactionsController);
  });

  it('should create a transaction using the authenticated user ID', async () => {
    const dto = {
      description: 'Compra no mercado',
      amount: 150.5,
      categoryId: 'category-123',
      date: '2026-12-14T12:00:00.000Z',
      type: 'EXPENSE' as const,
    };

    const expectedResult = {
      id: transactionId,
      ...dto,
      userId,
    };

    transactionsService.create.mockResolvedValue(expectedResult);

    const result = await controller.create(request, dto);

    expect(transactionsService.create).toHaveBeenCalledWith(userId, dto);
    expect(result).toEqual(expectedResult);
  });

  it('should list transactions using the authenticated user ID and filters', async () => {
    const query = {
      page: 1,
      limit: 10,
      type: 'EXPENSE' as const,
    };

    const expectedResult = {
      data: [
        {
          id: transactionId,
          description: 'Compra no mercado',
          amount: 150.5,
          userId,
        },
      ],
      meta: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    };

    transactionsService.findAll.mockResolvedValue(expectedResult);

    const result = await controller.findAll(request, query);

    expect(transactionsService.findAll).toHaveBeenCalledWith(userId, query);
    expect(result).toEqual(expectedResult);
  });

  it('should return the dashboard for the authenticated user', async () => {
    const query = {
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    };

    const expectedResult = {
      currentBalance: '2000.00',
      totalIncome: '1500.00',
      totalExpenses: '500.00',
      topExpenseCategories: [],
    };

    transactionsService.getDashboard.mockResolvedValue(expectedResult);

    const result = await controller.findDashboard(request, query);

    expect(transactionsService.getDashboard).toHaveBeenCalledWith(
      userId,
      query,
    );
    expect(result).toEqual(expectedResult);
  });

  it('should find a transaction using its ID and authenticated user ID', async () => {
    const expectedResult = {
      id: transactionId,
      description: 'Compra no mercado',
      amount: 150.5,
      userId,
    };

    transactionsService.findOne.mockResolvedValue(expectedResult);

    const result = await controller.findOne(request, transactionId);

    expect(transactionsService.findOne).toHaveBeenCalledWith(
      userId,
      transactionId,
    );
    expect(result).toEqual(expectedResult);
  });

  it('should update a transaction using its ID and authenticated user ID', async () => {
    const dto = {
      description: 'Compra atualizada',
      amount: 200,
    };

    const expectedResult = {
      id: transactionId,
      ...dto,
      userId,
    };

    transactionsService.update.mockResolvedValue(expectedResult);

    const result = await controller.update(request, transactionId, dto);

    expect(transactionsService.update).toHaveBeenCalledWith(
      userId,
      transactionId,
      dto,
    );
    expect(result).toEqual(expectedResult);
  });

  it('should remove a transaction using its ID and authenticated user ID', async () => {
    transactionsService.remove.mockResolvedValue(undefined);

    await expect(
      controller.remove(request, transactionId),
    ).resolves.toBeUndefined();

    expect(transactionsService.remove).toHaveBeenCalledWith(
      userId,
      transactionId,
    );
  });
});
