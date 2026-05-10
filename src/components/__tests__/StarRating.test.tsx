import { render, screen, fireEvent } from '@testing-library/react'
import StarRating from '../StarRating'

describe('StarRating', () => {
  it('renders 5 star buttons', () => {
    render(<StarRating value={0} onChange={jest.fn()} />)
    expect(screen.getAllByRole('button')).toHaveLength(5)
  })

  it('calls onChange with the star index (1-based) on click', () => {
    const onChange = jest.fn()
    render(<StarRating value={0} onChange={onChange} />)
    fireEvent.click(screen.getAllByRole('button')[2]) // 3rd star
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it('calls onChange with 0 when clicking the current rating star (toggle off)', () => {
    const onChange = jest.fn()
    render(<StarRating value={3} onChange={onChange} />)
    fireEvent.click(screen.getAllByRole('button')[2]) // 3rd star = current rating
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it('does not call onChange when disabled', () => {
    const onChange = jest.fn()
    render(<StarRating value={3} onChange={onChange} disabled />)
    fireEvent.click(screen.getAllByRole('button')[0])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('marks stars up to value as filled', () => {
    render(<StarRating value={3} onChange={jest.fn()} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons[0]).toHaveAttribute('data-filled', 'true')
    expect(buttons[1]).toHaveAttribute('data-filled', 'true')
    expect(buttons[2]).toHaveAttribute('data-filled', 'true')
    expect(buttons[3]).toHaveAttribute('data-filled', 'false')
    expect(buttons[4]).toHaveAttribute('data-filled', 'false')
  })
})
