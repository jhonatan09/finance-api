import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { TransactionQueryDto } from './dto/transaction-query.dto';

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  private async validateCategory(
    categoryId: string,
    userId: string,
  ): Promise<void> {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }
  }

  async create(userId: string, data: CreateTransactionDto) {
    await this.validateCategory(data.categoryId, userId);

    return this.prisma.transaction.create({
      data: {
        description: data.description,
        amount: data.amount,
        categoryId: data.categoryId,
        date: new Date(data.date),
        type: data.type,
        userId,
      },
    });
  }

  async findAll(userId: string, query: TransactionQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    if (
      query.startDate &&
      query.endDate &&
      new Date(query.startDate) > new Date(query.endDate)
    ) {
      throw new BadRequestException(
        'A data inicial não pode ser posterior à data final.',
      );
    }

    const startDate = query.startDate ? new Date(query.startDate) : undefined;

    let endDate: Date | undefined;

    if (query.endDate) {
      endDate = new Date(query.endDate);

      // Quando receber somente YYYY-MM-DD,
      // considera o dia final inteiro.
      if (/^\d{4}-\d{2}-\d{2}$/.test(query.endDate)) {
        endDate.setUTCHours(23, 59, 59, 999);
      }
    }

    const where = {
      userId,
      ...(query.type && {
        type: query.type,
      }),
      ...(query.categoryId && {
        categoryId: query.categoryId,
      }),
      ...((startDate || endDate) && {
        date: {
          ...(startDate && { gte: startDate }),
          ...(endDate && { lte: endDate }),
        },
      }),
    };

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          date: 'desc',
        },
      }),
      this.prisma.transaction.count({
        where,
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(userId: string, id: string) {
    const transaction = await this.prisma.transaction.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transação não encontrada.');
    }

    return transaction;
  }

  async update(userId: string, id: string, data: UpdateTransactionDto) {
    const existingTransaction = await this.prisma.transaction.findFirst({
      where: {
        id,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!existingTransaction) {
      throw new NotFoundException('Transação não encontrada.');
    }

    if (data.categoryId) {
      await this.validateCategory(data.categoryId, userId);
    }

    await this.prisma.transaction.updateMany({
      where: {
        id,
        userId,
      },
      data: {
        ...(data.description !== undefined && {
          description: data.description,
        }),
        ...(data.amount !== undefined && {
          amount: data.amount,
        }),
        ...(data.categoryId !== undefined && {
          categoryId: data.categoryId,
        }),
        ...(data.date !== undefined && {
          date: new Date(data.date),
        }),
        ...(data.type !== undefined && {
          type: data.type,
        }),
      },
    });

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.prisma.transaction.deleteMany({
      where: {
        id,
        userId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Transação não encontrada.');
    }
  }

  async getDashboard(userId: string, query: DashboardQueryDto) {
    if (
      query.startDate &&
      query.endDate &&
      new Date(query.startDate) > new Date(query.endDate)
    ) {
      throw new BadRequestException(
        'A data inicial não pode ser posterior à data final.',
      );
    }

    const startDate = query.startDate ? new Date(query.startDate) : undefined;

    let endDate = query.endDate ? new Date(query.endDate) : undefined;

    if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(query.endDate!)) {
      endDate.setUTCHours(23, 59, 59, 999);
    }

    const periodWhere = {
      userId,
      ...((startDate || endDate) && {
        date: {
          ...(startDate && { gte: startDate }),
          ...(endDate && { lte: endDate }),
        },
      }),
    };

    const [
      allIncome,
      allExpenses,
      periodIncome,
      periodExpenses,
      topExpenseGroups,
    ] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: {
          userId,
          type: 'INCOME',
        },
        _sum: {
          amount: true,
        },
      }),

      this.prisma.transaction.aggregate({
        where: {
          userId,
          type: 'EXPENSE',
        },
        _sum: {
          amount: true,
        },
      }),

      this.prisma.transaction.aggregate({
        where: {
          ...periodWhere,
          type: 'INCOME',
        },
        _sum: {
          amount: true,
        },
      }),

      this.prisma.transaction.aggregate({
        where: {
          ...periodWhere,
          type: 'EXPENSE',
        },
        _sum: {
          amount: true,
        },
      }),

      this.prisma.transaction.groupBy({
        by: ['categoryId'],
        where: {
          ...periodWhere,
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
      }),
    ]);

    const incomeAmount = allIncome._sum.amount;
    const expenseAmount = allExpenses._sum.amount;

    let currentBalance: string;

    if (incomeAmount && expenseAmount) {
      currentBalance = incomeAmount.minus(expenseAmount).toFixed(2);
    } else if (incomeAmount) {
      currentBalance = incomeAmount.toFixed(2);
    } else if (expenseAmount) {
      currentBalance = expenseAmount.negated().toFixed(2);
    } else {
      currentBalance = '0.00';
    }

    const categoryIds = topExpenseGroups.map((group) => group.categoryId);

    const categories = await this.prisma.category.findMany({
      where: {
        id: {
          in: categoryIds,
        },
        userId,
      },
      select: {
        id: true,
        name: true,
      },
    });

    const categoryMap = new Map(
      categories.map((category) => [category.id, category.name]),
    );

    return {
      currentBalance,
      totalIncome: periodIncome._sum.amount?.toFixed(2) ?? '0.00',
      totalExpenses: periodExpenses._sum.amount?.toFixed(2) ?? '0.00',
      topExpenseCategories: topExpenseGroups.map((group) => ({
        categoryId: group.categoryId,
        categoryName: categoryMap.get(group.categoryId),
        totalExpenses: group._sum.amount?.toFixed(2) ?? '0.00',
      })),
    };
  }
}
