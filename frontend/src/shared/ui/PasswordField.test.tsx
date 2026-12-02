import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Formik } from 'formik';
import { describe, expect, it } from 'vitest';
import { PasswordField } from './FormikFields';

describe('PasswordField', () => {
  it('muestra y oculta la contraseña', async () => {
    render(
      <Formik initialValues={{ password: '' }} onSubmit={() => undefined}>
        <PasswordField name="password" label="Contraseña" />
      </Formik>,
    );
    const input = screen.getByLabelText('Contraseña');
    await userEvent.type(input, 'secreta-123');
    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('secreta-123');

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(input).toHaveAttribute('type', 'password');
  });
});
