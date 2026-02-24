type PaginationInput = {
  page?: number;
  size?: number;
};

export type PaginationMeta = {
  PageNumber: number;
  PageSize: number;
  skip: number;
  take: number;
};

function normalizePositiveInt(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  const normalized = Math.floor(value);
  if (normalized < 1) {
    return fallback;
  }

  return normalized;
}

export function buildPagination(input: PaginationInput): PaginationMeta {
  const PageNumber = normalizePositiveInt(input.page, 1);
  const PageSize = normalizePositiveInt(input.size, 10);

  return {
    PageNumber,
    PageSize,
    skip: (PageNumber - 1) * PageSize,
    take: PageSize,
  };
}

export function buildPaginatedResponse<T>(params: {
  Message: string;
  Object: T[];
  PageNumber: number;
  PageSize: number;
  TotalSize: number;
}) {
  return {
    Success: true,
    Message: params.Message,
    Object: params.Object,
    PageNumber: params.PageNumber,
    PageSize: params.PageSize,
    TotalSize: params.TotalSize,
    Errors: null,
  };
}
