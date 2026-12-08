import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '../i18n';
import Pagination from '../components/Pagination';

describe('Pagination', () => {
  test('renders nothing for a single page', () => {
    const { container } = render(<Pagination meta={{ page: 1, totalPages: 1 }} onPage={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
  test('previous is disabled on the first page and next requests page 2', async () => {
    const onPage = vi.fn();
    render(<Pagination meta={{ page: 1, totalPages: 3 }} onPage={onPage} />);
    const [prev, next] = screen.getAllByRole('button');
    expect(prev).toBeDisabled();
    await userEvent.click(next);
    expect(onPage).toHaveBeenCalledWith(2);
  });
});
