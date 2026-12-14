import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';

import { TransactionsService } from './transactions.service';
import { PrismaService } from '../prisma/prisma.service';

// Simula os métodos Decimal utilizados pelo Prisma no dashboard.
interface DecimalMock {
  minus(other: DecimalMock): DecimalMock;
  negated(): DecimalMock;
  toFixed(digits: number): string;
  toString(): string;
}

const makeDecimal = (value: string): DecimalMock => ({
  minus: (other) =>
    makeDecimal((Number(value) - Number(other.toString())).toFixed(2)),

  negated: () => makeDecimal((-Number(value)).toFixed(2)),

  toFixed: (digits) => Number(value).toFixed(digits),

  toString: () => value,
});

describe('TransactionsService', () => {
  let service: TransactionsService;

  let prismaService: {
    category: {
      findFirst: jest.Mock;
      findMany: jest.Mock;
    };
    transaction: {
      create: jest.Mock;
      findMany: jest.Mock;
      findFirst: jest.Mock;
      count: jest.Mock;
      updateMany: jest.Mock;
      deleteMany: jest.Mock;
      aggregate: jest.Mock;
      groupBy: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaService = {
      category: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
      },
      transaction: {
        create: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        count: jest.fn(),
        updateMany: jest.fn(),
        deleteMany: jest.fn(),
        aggregate: jest.fn(),
        groupBy: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: PrismaService,
          useValue: prismaService,
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
  });

  describe('create', () => {
    it('should create a transaction associated with the user', async () => {
      const userId = 'user-123';

      const transactionData = {
        description: 'Compra no mercado',
        amount: 150.5,
        categoryId: 'category-123',
        date: '2026-12-14T12:00:00.000Z',
        type: 'EXPENSE' as const,
      };

      const createdTransaction = {
        id: 'transaction-123',
        ...transactionData,
        amount: 150.5,
        date: new Date(transactionData.date),
        userId,
      };

      prismaService.category.findFirst.mockResolvedValue({
        id: transactionData.categoryId,
      });

      prismaService.transaction.create.mockResolvedValue(createdTransaction);

      const result = await service.create(userId, transactionData);

      expect(prismaService.category.findFirst).toHaveBeenCalledWith({
        where: {
          id: transactionData.categoryId,
          userId,
        },
        select: {
          id: true,
        },
      });

      expect(prismaService.transaction.create).toHaveBeenCalledWith({
        data: {
          description: transactionData.description,
          amount: transactionData.amount,
          categoryId: transactionData.categoryId,
          date: new Date(transactionData.date),
          type: transactionData.type,
          userId,
        },
      });

      expect(result).toEqual(createdTransaction);
    });

    it('should throw NotFoundException when category does not belong to the user', async () => {
      prismaService.category.findFirst.mockResolvedValue(null);

      await expect(
        service.create('user-123', {
          description: 'Compra no mercado',
          amount: 150.5,
          categoryId: 'category-456',
          date: '2026-12-14T12:00:00.000Z',
          type: 'EXPENSE',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(prismaService.transaction.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated transactions with filters', async () => {
      const userId = 'user-123';

      const query = {
        page: 2,
        limit: 5,
        type: 'EXPENSE' as const,
        categoryId: 'category-123',
        startDate: '2026-12-01',
        endDate: '2026-12-31',
      };

      const transactions = [
        {
          id: 'transaction-123',
          description: 'Compra no mercado',
          amount: 150,
          userId,
        },
      ];

      prismaService.transaction.findMany.mockResolvedValue(transactions);
      prismaService.transaction.count.mockResolvedValue(8);

      const result = await service.findAll(userId, query);

      const expectedWhere = {
        userId,
        type: 'EXPENSE',
        categoryId: 'category-123',
        date: {
          gte: new Date('2026-12-01'),
          lte: new Date('2026-12-31T23:59:59.999Z'),
        },
      };

      expect(prismaService.transaction.findMany).toHaveBeenCalledWith({
        where: expectedWhere,
        skip: 5,
        take: 5,
        orderBy: {
          date: 'desc',
        },
      });

      expect(prismaService.transaction.count).toHaveBeenCalledWith({
        where: expectedWhere,
      });

      expect(result).toEqual({
        data: transactions,
        meta: {
          total: 8,
          page: 2,
          limit: 5,
          totalPages: 2,
        },
      });
    });

    it('should reject a date range where start date is after end date', async () => {
      await expect(
        service.findAll('user-123', {
          startDate: '2026-12-20',
          endDate: '2026-12-10',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prismaService.transaction.findMany).not.toHaveBeenCalled();
      expect(prismaService.transaction.count).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a transaction belonging to the user', async () => {
      const userId = 'user-123';
      const transactionId = 'transaction-123';

      const transaction = {
        id: transactionId,
        description: 'Compra no mercado',
        amount: 150,
        userId,
      };

      prismaService.transaction.findFirst.mockResolvedValue(transaction);

      const result = await service.findOne(userId, transactionId);

      expect(prismaService.transaction.findFirst).toHaveBeenCalledWith({
        where: {
          id: transactionId,
          userId,
        },
      });

      expect(result).toEqual(transaction);
    });

    it('should throw NotFoundException when transaction does not belong to the user', async () => {
      prismaService.transaction.findFirst.mockResolvedValue(null);

      await expect(
        service.findOne('user-123', 'transaction-456'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a transaction belonging to the user', async () => {
      const userId = 'user-123';
      const transactionId = 'transaction-123';

      const updateData = {
        description: 'Compra atualizada',
        amount: 200,
        categoryId: 'category-456',
        date: '2026-12-14T12:00:00.000Z',
        type: 'EXPENSE' as const,
      };

      const updatedTransaction = {
        id: transactionId,
        description: updateData.description,
        amount: updateData.amount,
        categoryId: updateData.categoryId,
        date: new Date(updateData.date),
        type: updateData.type,
        userId,
      };

      prismaService.transaction.findFirst
        .mockResolvedValueOnce({ id: transactionId })
        .mockResolvedValueOnce(updatedTransaction);

      prismaService.category.findFirst.mockResolvedValue({
        id: updateData.categoryId,
      });

      prismaService.transaction.updateMany.mockResolvedValue({
        count: 1,
      });

      const result = await service.update(userId, transactionId, updateData);

      expect(prismaService.category.findFirst).toHaveBeenCalledWith({
        where: {
          id: updateData.categoryId,
          userId,
        },
        select: {
          id: true,
        },
      });

      expect(prismaService.transaction.updateMany).toHaveBeenCalledWith({
        where: {
          id: transactionId,
          userId,
        },
        data: {
          description: updateData.description,
          amount: updateData.amount,
          categoryId: updateData.categoryId,
          date: new Date(updateData.date),
          type: updateData.type,
        },
      });

      expect(result).toEqual(updatedTransaction);
    });

    it('should throw NotFoundException when transaction does not belong to the user', async () => {
      prismaService.transaction.findFirst.mockResolvedValue(null);

      await expect(
        service.update('user-123', 'transaction-456', {
          description: 'Compra atualizada',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(prismaService.transaction.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a transaction belonging to the user', async () => {
      prismaService.transaction.deleteMany.mockResolvedValue({
        count: 1,
      });

      await expect(
        service.remove('user-123', 'transaction-123'),
      ).resolves.toBeUndefined();

      expect(prismaService.transaction.deleteMany).toHaveBeenCalledWith({
        where: {
          id: 'transaction-123',
          userId: 'user-123',
        },
      });
    });

    it('should throw NotFoundException when transaction cannot be removed', async () => {
      prismaService.transaction.deleteMany.mockResolvedValue({
        count: 0,
      });

      await expect(
        service.remove('user-123', 'transaction-456'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getDashboard', () => {
    it('should calculate balance, period totals and top expense categories', async () => {
      const userId = 'user-123';

      prismaService.transaction.aggregate
        .mockResolvedValueOnce({
          _sum: { amount: makeDecimal('3000.00') },
        })
        .mockResolvedValueOnce({
          _sum: { amount: makeDecimal('1000.00') },
        })
        .mockResolvedValueOnce({
          _sum: { amount: makeDecimal('1500.00') },
        })
        .mockResolvedValueOnce({
          _sum: { amount: makeDecimal('500.00') },
        });

      prismaService.transaction.groupBy.mockResolvedValue([
        {
          categoryId: 'category-123',
          _sum: { amount: makeDecimal('300.00') },
        },
        {
          categoryId: 'category-456',
          _sum: { amount: makeDecimal('200.00') },
        },
      ]);

      prismaService.category.findMany.mockResolvedValue([
        {
          id: 'category-123',
          name: 'Alimentação',
        },
        {
          id: 'category-456',
          name: 'Transporte',
        },
      ]);

      const result = await service.getDashboard(userId, {
        startDate: '2026-12-01',
        endDate: '2026-12-31',
      });

      expect(prismaService.transaction.aggregate).toHaveBeenCalledTimes(4);

      expect(prismaService.transaction.groupBy).toHaveBeenCalledWith({
        by: ['categoryId'],
        where: {
          userId,
          date: {
            gte: new Date('2026-12-01'),
            lte: new Date('2026-12-31T23:59:59.999Z'),
          },
          type: 'EXPENSE',
        },
        _sum: {
          amount: true,
        },
        orderBy: {
          _sum: {
            amount: 'desc',
          },
        },
        take: 3,
      });

      expect(prismaService.category.findMany).toHaveBeenCalledWith({
        where: {
          id: {
            in: ['category-123', 'category-456'],
          },
          userId,
        },
        select: {
          id: true,
          name: true,
        },
      });

      expect(result).toEqual({
        currentBalance: '2000.00',
        totalIncome: '1500.00',
        totalExpenses: '500.00',
        topExpenseCategories: [
          {
            categoryId: 'category-123',
            categoryName: 'Alimentação',
            totalExpenses: '300.00',
          },
          {
            categoryId: 'category-456',
            categoryName: 'Transporte',
            totalExpenses: '200.00',
          },
        ],
      });
    });

    it('should reject a date range where start date is after end date', async () => {
      await expect(
        service.getDashboard('user-123', {
          startDate: '2026-12-20',
          endDate: '2026-12-10',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prismaService.transaction.aggregate).not.toHaveBeenCalled();
      expect(prismaService.transaction.groupBy).not.toHaveBeenCalled();
    });
  });
});
