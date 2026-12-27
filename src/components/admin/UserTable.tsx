import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, UserPlus, Shield, Trash2, CheckCircle2,
  XCircle, Search, X, ShieldAlert, Check, RefreshCw,
  Pencil, Eye, EyeOff, AlertCircle, Lock
} from 'lucide-react';
import { api, type StaffUser } from '../../services/api';
import { currentUser, type UserRole } from '../../store/authStore';
import { useStore } from '@nanostores/react';
import './UserTable.css';

const ROLE_OPTIONS: { value: UserRole; label: string; desc: string }[] = [
  { value: 'SUPERADMIN', label: 'Superadmin', desc: 'Control total de usuarios, sistema y configuración.' },
  { value: 'ADMINISTRADOR', label: 'Administrador', desc: 'Gestión de casas, tarifas, reservas, pagos y reportes.' },
  { value: 'RECEPCIONISTA', label: 'Recepcionista', desc: 'Reservas, calendario, huéspedes y check-ins.' },
  { value: 'USUARIO', label: 'Huésped / Usuario', desc: 'Consulta y reserva en el sitio público.' },
];

const ROLE_LABEL: Record<string, string> = {
  SUPERADMIN: 'Superadmin',
  ADMINISTRADOR: 'Administrador',
  RECEPCIONISTA: 'Recepcionista',
  USUARIO: 'Huésped',
};

function getUserRoles(user: StaffUser): UserRole[] {
  if (Array.isArray(user.availableRoles) && user.availableRoles.length > 0) {
    return user.availableRoles;
  }
  return [user.role];
}

export function UserTable() {
  const loggedInUser = useStore(currentUser);
  const isSuperadmin = loggedInUser?.role === 'SUPERADMIN';

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    availableRoles: ['RECEPCIONISTA'] as UserRole[],
  });
  const [showCreatePwd, setShowCreatePwd] = useState(false);
  const [createError, setCreateError] = useState('');

  // Edit modal (name, email, roles, optional password reset)
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    availableRoles: [] as UserRole[],
  });
  const [showEditPwd, setShowEditPwd] = useState(false);
  const [editError, setEditError] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const assignableRoles = useMemo(
    () => ROLE_OPTIONS.filter((r) => isSuperadmin || r.value !== 'SUPERADMIN'),
    [isSuperadmin]
  );

  const showNotification = (text: string, type: 'success' | 'error' = 'success') => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 4500);
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch {
      showNotification('Error al cargar la lista de usuarios', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (!isCreateOpen && !editingUser) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCreateOpen(false);
        setEditingUser(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCreateOpen, editingUser]);

  const toggleRoleInList = (list: UserRole[], role: UserRole): UserRole[] => {
    if (list.includes(role)) {
      return list.filter((r) => r !== role);
    }
    return [...list, role];
  };

  const openCreateModal = () => {
    setCreateForm({
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      availableRoles: ['RECEPCIONISTA'],
    });
    setShowCreatePwd(false);
    setCreateError('');
    setIsCreateOpen(true);
  };

  const openEditModal = (user: StaffUser) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      email: user.email,
      password: '',
      confirmPassword: '',
      availableRoles: getUserRoles(user),
    });
    setShowEditPwd(false);
    setEditError('');
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');

    const name = createForm.name.trim();
    const email = createForm.email.trim().toLowerCase();

    if (name.length < 2) {
      setCreateError('El nombre completo debe tener al menos 2 caracteres.');
      return;
    }
    if (createForm.password.length < 8) {
      setCreateError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (createForm.password !== createForm.confirmPassword) {
      setCreateError('Las contraseñas no coinciden.');
      return;
    }
    if (createForm.availableRoles.length === 0) {
      setCreateError('Selecciona al menos un rol para el usuario.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createUser({
        name,
        email,
        password: createForm.password,
        availableRoles: createForm.availableRoles,
      });
      if (res.success) {
        showNotification(`Usuario "${name}" creado con ${createForm.availableRoles.length} rol(es).`);
        setIsCreateOpen(false);
        await fetchUsers();
      } else {
        setCreateError(res.error || 'No se pudo crear el usuario.');
      }
    } catch (err: any) {
      setCreateError(err?.message || 'Error de conexión.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditError('');

    const name = editForm.name.trim();
    const email = editForm.email.trim().toLowerCase();

    if (name.length < 2) {
      setEditError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (editForm.availableRoles.length === 0) {
      setEditError('El usuario debe conservar al menos un rol.');
      return;
    }
    if (editForm.password) {
      if (editForm.password.length < 8) {
        setEditError('La nueva contraseña debe tener al menos 8 caracteres.');
        return;
      }
      if (editForm.password !== editForm.confirmPassword) {
        setEditError('La confirmación de contraseña no coincide.');
        return;
      }
    }
    if (
      editingUser.id === loggedInUser?.id &&
      loggedInUser?.role &&
      !editForm.availableRoles.includes(loggedInUser.role)
    ) {
      setEditError('No puedes quitarte el rol con el que tienes sesión activa.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.updateUser(editingUser.id, {
        name,
        email,
        availableRoles: editForm.availableRoles,
        ...(editForm.password ? { password: editForm.password } : {}),
      });
      if (res.success) {
        showNotification(`Usuario "${name}" actualizado correctamente.`);
        setEditingUser(null);
        await fetchUsers();
      } else {
        setEditError(res.error || 'No se pudo actualizar el usuario.');
      }
    } catch (err: any) {
      setEditError(err?.message || 'Error de conexión.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (user: StaffUser) => {
    if (user.id === loggedInUser?.id) {
      showNotification('No puedes desactivar tu propia cuenta', 'error');
      return;
    }
    const newStatus = !user.isActive;
    const res = await api.updateUserStatus(user.id, newStatus);
    if (res.success) {
      showNotification(`Usuario "${user.name}" ${newStatus ? 'activado' : 'desactivado'}.`);
      await fetchUsers();
    } else {
      showNotification(res.error || 'Error al modificar estado', 'error');
    }
  };

  const handleDeleteUser = async (user: StaffUser) => {
    if (user.id === loggedInUser?.id) {
      showNotification('No puedes eliminar tu propia cuenta', 'error');
      return;
    }
    if (!confirm(`¿Estás seguro de eliminar permanentemente a "${user.name}" (${user.email})?`)) {
      return;
    }
    const res = await api.deleteUser(user.id);
    if (res.success) {
      showNotification(`Usuario "${user.name}" eliminado correctamente.`);
      await fetchUsers();
    } else {
      showNotification(res.error || 'Error al eliminar usuario', 'error');
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const roles = getUserRoles(u);
      const matchesRole = roleFilter === 'ALL' || roles.includes(roleFilter as UserRole);
      if (!matchesRole) return false;
      if (!q) return true;
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        roles.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [users, search, roleFilter]);

  const stats = useMemo(() => {
    const active = users.filter((u) => u.isActive).length;
    const multiRole = users.filter((u) => getUserRoles(u).length > 1).length;
    return { total: users.length, active, multiRole };
  }, [users]);

  const renderRoleBadge = (role: string) => {
    switch (role) {
      case 'SUPERADMIN':
        return (
          <span key={role} className="role-badge role-superadmin">
            <ShieldAlert size={11} /> Superadmin
          </span>
        );
      case 'ADMINISTRADOR':
        return (
          <span key={role} className="role-badge role-admin">
            <Shield size={11} /> Administrador
          </span>
        );
      case 'RECEPCIONISTA':
        return (
          <span key={role} className="role-badge role-receptionist">
            <Users size={11} /> Recepcionista
          </span>
        );
      default:
        return (
          <span key={role} className="role-badge role-user">
            Huésped
          </span>
        );
    }
  };

  const canModifyUser = (target: StaffUser) => {
    if (isSuperadmin) return true;
    return !getUserRoles(target).includes('SUPERADMIN');
  };

  return (
    <div className="users-container">
      {notification && (
        <div
          className={`users-toast ${notification.type === 'success' ? 'users-toast-ok' : 'users-toast-err'}`}
          role="status"
        >
          {notification.type === 'success' ? <Check size={16} /> : <XCircle size={16} />}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Compact stats */}
      <div className="users-stats-grid">
        <div className="users-stat-card">
          <span className="users-stat-label">Total cuentas</span>
          <span className="users-stat-value">{stats.total}</span>
        </div>
        <div className="users-stat-card">
          <span className="users-stat-label">Activas</span>
          <span className="users-stat-value">{stats.active}</span>
        </div>
        <div className="users-stat-card">
          <span className="users-stat-label">Con múltiples roles</span>
          <span className="users-stat-value">{stats.multiRole}</span>
        </div>
      </div>

      {/* Header bar */}
      <div className="users-header">
        <div>
          <h2 className="users-title">
            <Users size={20} style={{ color: '#1E3A34' }} />
            Usuarios y Equipo
          </h2>
          <p className="users-subtitle">
            Asigna uno o varios roles a cada cuenta. Al iniciar sesión, los perfiles multi-rol eligen con qué rol entrar.
          </p>
        </div>

        <div className="users-header-actions">
          <div className="users-search-wrap">
            <Search size={16} className="users-search-icon" />
            <input
              type="text"
              placeholder="Buscar nombre, correo o rol..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="users-search-input"
            />
          </div>

          <select
            aria-label="Filtrar por rol"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="users-filter-select"
          >
            <option value="ALL">Todos los roles</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {ROLE_LABEL[r.value]}
              </option>
            ))}
          </select>

          <button type="button" onClick={fetchUsers} className="btn-icon-action" title="Recargar lista">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>

          <button type="button" onClick={openCreateModal} className="users-btn-new">
            <UserPlus size={17} />
            Crear usuario
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="users-table-card">
        {loading && users.length === 0 ? (
          <div className="users-empty">Cargando usuarios...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="users-empty">No se encontraron usuarios con esos criterios.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="users-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Roles asignados</th>
                  <th>Estado</th>
                  <th>Último acceso</th>
                  <th style={{ textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const roles = getUserRoles(user);
                  const isSelf = user.id === loggedInUser?.id;
                  const editable = canModifyUser(user);
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="user-cell">
                          <div className="user-avatar">
                            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div>
                            <span className="user-name">
                              {user.name}
                              {isSelf && <span className="user-self-tag">Tú</span>}
                            </span>
                            <span className="user-email">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="roles-stack">
                          {roles.map((r) => renderRoleBadge(r))}
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${user.isActive ? 'status-active' : 'status-inactive'}`}>
                          <span className="status-dot"></span>
                          {user.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="users-date-cell">
                        {user.lastLogin
                          ? new Date(user.lastLogin).toLocaleString('es-CO', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Sin ingresos'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="user-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => openEditModal(user)}
                            className="btn-icon-action"
                            title={editable ? 'Editar usuario, roles o contraseña' : 'Solo Superadmin'}
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            disabled={isSelf || !editable}
                            onClick={() => handleToggleStatus(user)}
                            className="btn-icon-action"
                            title={
                              isSelf
                                ? 'No puedes desactivar tu cuenta'
                                : user.isActive
                                ? 'Desactivar acceso'
                                : 'Reactivar acceso'
                            }
                          >
                            {user.isActive ? (
                              <XCircle size={15} style={{ color: '#dc2626' }} />
                            ) : (
                              <CheckCircle2 size={15} style={{ color: '#059669' }} />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isSelf || !editable}
                            onClick={() => handleDeleteUser(user)}
                            className="btn-icon-action btn-icon-danger"
                            title={isSelf ? 'No puedes eliminar tu cuenta' : 'Eliminar usuario'}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: CREAR USUARIO */}
      {isCreateOpen && (
        <div className="modal-overlay" onClick={() => setIsCreateOpen(false)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-label="Crear usuario" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-users">
              <div>
                <h3 className="modal-title-users">Crear usuario</h3>
                <p className="modal-subtitle-users">Configura credenciales y uno o más roles.</p>
              </div>
              <button type="button" onClick={() => setIsCreateOpen(false)} className="modal-close-btn" aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <div className="modal-body-users">
                {createError && (
                  <div className="modal-error-banner">
                    <AlertCircle size={16} />
                    <span>{createError}</span>
                  </div>
                )}

                <div>
                  <label className="modal-label" htmlFor="create-user-name">Nombre completo</label>
                  <input
                    id="create-user-name"
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    placeholder="Ej: Camilo Pérez"
                    className="modal-input"
                  />
                </div>

                <div>
                  <label className="modal-label" htmlFor="create-user-email">Correo electrónico</label>
                  <input
                    id="create-user-email"
                    type="email"
                    required
                    autoComplete="off"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    placeholder="nombre@villamcj.com"
                    className="modal-input"
                  />
                </div>

                <div className="modal-two-col">
                  <div>
                    <label className="modal-label" htmlFor="create-user-pwd">Contraseña inicial</label>
                    <div className="pwd-input-wrap">
                      <input
                        id="create-user-pwd"
                        type={showCreatePwd ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={createForm.password}
                        onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                        placeholder="Mínimo 8 caracteres"
                        className="modal-input pwd-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCreatePwd((s) => !s)}
                        className="pwd-toggle-btn"
                        aria-label={showCreatePwd ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        {showCreatePwd ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="modal-label" htmlFor="create-user-confirm">Confirmar contraseña</label>
                    <input
                      id="create-user-confirm"
                      type={showCreatePwd ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={createForm.confirmPassword}
                      onChange={(e) => setCreateForm({ ...createForm, confirmPassword: e.target.value })}
                      placeholder="Repite la contraseña"
                      className="modal-input"
                    />
                  </div>
                </div>

                <div>
                  <span className="modal-label">Roles permitidos ({createForm.availableRoles.length})</span>
                  <div className="roles-checklist">
                    {assignableRoles.map((role) => {
                      const checked = createForm.availableRoles.includes(role.value);
                      return (
                        <label
                          key={role.value}
                          className={`role-check-item ${checked ? 'role-check-item-active' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCreateForm((prev) => ({
                                ...prev,
                                availableRoles: toggleRoleInList(prev.availableRoles, role.value),
                              }))
                            }
                          />
                          <div>
                            <div className="role-check-title">{role.label}</div>
                            <div className="role-check-desc">{role.desc}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="modal-actions-footer">
                <button type="button" onClick={() => setIsCreateOpen(false)} className="btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Creando...' : 'Crear usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR USUARIO */}
      {editingUser && (
        <div className="modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-label="Editar usuario" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-users">
              <div>
                <h3 className="modal-title-users">Editar usuario</h3>
                <p className="modal-subtitle-users">{editingUser.email}</p>
              </div>
              <button type="button" onClick={() => setEditingUser(null)} className="modal-close-btn" aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditUser}>
              <div className="modal-body-users">
                {editError && (
                  <div className="modal-error-banner">
                    <AlertCircle size={16} />
                    <span>{editError}</span>
                  </div>
                )}

                <div>
                  <label className="modal-label" htmlFor="edit-user-name">Nombre completo</label>
                  <input
                    id="edit-user-name"
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="modal-input"
                  />
                </div>

                <div>
                  <label className="modal-label" htmlFor="edit-user-email">Correo electrónico</label>
                  <input
                    id="edit-user-email"
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="modal-input"
                  />
                </div>

                <div>
                  <span className="modal-label">Roles permitidos ({editForm.availableRoles.length})</span>
                  <div className="roles-checklist">
                    {assignableRoles.map((role) => {
                      const checked = editForm.availableRoles.includes(role.value);
                      return (
                        <label
                          key={role.value}
                          className={`role-check-item ${checked ? 'role-check-item-active' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setEditForm((prev) => ({
                                ...prev,
                                availableRoles: toggleRoleInList(prev.availableRoles, role.value),
                              }))
                            }
                          />
                          <div>
                            <div className="role-check-title">{role.label}</div>
                            <div className="role-check-desc">{role.desc}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="modal-pwd-reset-box">
                  <div className="modal-pwd-reset-head">
                    <Lock size={14} />
                    <span>Restablecer contraseña (opcional)</span>
                  </div>
                  <div className="modal-two-col">
                    <div className="pwd-input-wrap">
                      <input
                        type={showEditPwd ? 'text' : 'password'}
                        minLength={8}
                        autoComplete="new-password"
                        value={editForm.password}
                        onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                        placeholder="Nueva (mín. 8 car.)"
                        className="modal-input pwd-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditPwd((s) => !s)}
                        className="pwd-toggle-btn"
                        aria-label={showEditPwd ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        {showEditPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    <input
                      type={showEditPwd ? 'text' : 'password'}
                      minLength={8}
                      autoComplete="new-password"
                      value={editForm.confirmPassword}
                      onChange={(e) => setEditForm({ ...editForm, confirmPassword: e.target.value })}
                      placeholder="Confirmar nueva"
                      className="modal-input"
                    />
                  </div>
                </div>
              </div>

              <div className="modal-actions-footer">
                <button type="button" onClick={() => setEditingUser(null)} className="btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
