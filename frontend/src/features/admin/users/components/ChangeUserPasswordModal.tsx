'use client';

import { Form, Formik } from 'formik';
import { toast } from 'sonner';
import type { AdminUser } from '@/features/admin/auth/adapters/user.adapter';
import { ApiError, getErrorMessage } from '@/shared/api/errors';
import { Button } from '@/shared/ui/Button';
import { PasswordField } from '@/shared/ui/FormikFields';
import { Modal } from '@/shared/ui/Modal';
import { PASSWORD_MIN, resetPasswordSchema, type ResetPasswordValues } from '../adapters/users.schema';
import { useResetUserPassword } from '../hooks/useUsers';

/** El administrador cambia la contraseña de otro usuario sin conocer la anterior. */
export function ChangeUserPasswordModal({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const reset = useResetUserPassword();
  return (
    <Modal open onClose={onClose} title="Cambiar contraseña">
      <Formik<ResetPasswordValues>
        initialValues={{ password: '', confirmPassword: '' }}
        validationSchema={resetPasswordSchema}
        onSubmit={async (values) => {
          try {
            await reset.mutateAsync({ id: user.id, password: values.password });
            toast.success(`Contraseña de ${user.name} actualizada.`);
            onClose();
          } catch (e) {
            toast.error(e instanceof ApiError && e.details.length ? e.details.join(' · ') : getErrorMessage(e));
          }
        }}
      >
        {({ isSubmitting }) => (
          <Form noValidate className="space-y-3">
            <p className="text-sm text-slate-600">
              Nueva contraseña para <span className="font-medium text-slate-900">{user.name}</span> ({user.email}). Se cerrarán sus
              sesiones abiertas y deberá ingresar con la nueva contraseña.
            </p>
            <PasswordField name="password" label="Nueva contraseña" autoComplete="new-password" required hint={`Mínimo ${PASSWORD_MIN} caracteres.`} />
            <PasswordField
              name="confirmPassword"
              label="Confirmar nueva contraseña"
              autoComplete="new-password"
              required
              hint="Escríbela de nuevo para evitar errores."
            />
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" loading={isSubmitting}>
                Cambiar contraseña
              </Button>
            </div>
          </Form>
        )}
      </Formik>
    </Modal>
  );
}
