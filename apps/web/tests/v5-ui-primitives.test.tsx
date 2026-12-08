import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Badge,
  Button,
  Input,
  Separator,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../src/components/ui';
import { cn } from '../src/lib/cn';

describe('V5-01 Tailwind v4 & shadcn/ui Core Primitives', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('merges Tailwind classes cleanly via cn()', () => {
    expect(cn('px-2 py-1 text-sm', 'px-4', false && 'hidden')).toBe('py-1 text-sm px-4');
  });

  it('renders Button, Badge, Input, Separator, Tabs, and Tooltip with accessible 44px hit areas', () => {
    render(
      <TooltipProvider>
        <div>
          <Button variant="primary">Lập lá số</Button>
          <Badge variant="gold">Nam Phái</Badge>
          <Input aria-label="Họ tên" placeholder="Nhập họ tên" />
          <Separator />
          <Tabs defaultValue="a">
            <TabsList>
              <TabsTrigger value="a">Tổng Quan</TabsTrigger>
              <TabsTrigger value="b">Cung Đang Chọn</TabsTrigger>
            </TabsList>
            <TabsContent value="a">Nội dung A</TabsContent>
            <TabsContent value="b">Nội dung B</TabsContent>
          </Tabs>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Trợ giúp">
                ?
              </Button>
            </TooltipTrigger>
            <TooltipContent>Thông tin</TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>,
    );

    expect(screen.getByRole('button', { name: 'Lập lá số' }).className).toContain('min-h-[44px]');
    expect(screen.getByText('Nam Phái')).toBeTruthy();
    expect(screen.getByLabelText('Họ tên')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Tổng Quan' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Nội dung A')).toBeTruthy();
  });
});
