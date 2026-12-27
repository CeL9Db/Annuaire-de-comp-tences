import { useEffect, useState } from "react"
import { Link, Navigate, NavLink, Route, Routes } from "react-router-dom"

import { apiPath } from "../../shared/apiPaths.ts"
import { ROLE } from "../../shared/constants.ts"
import type { User } from "../../shared/types.ts"

import { AdminPage } from "./routes/Admin.tsx"
import { AnnuairePage } from "./routes/Annuaire.tsx"
import { FicheEtudiantPage } from "./routes/FicheEtudiant.tsx"
import {
  MesCompetencesPage,
  ModifierEtudiantPage,
} from "./routes/MesCompetences.tsx"

export function App() {
  const [user, setUser] = useState<User | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    fetch(apiPath.auth.me)
      .then((res) => (res.ok ? res.json() : null))
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setCheckingSession(false))
  }, [])

  async function logout() {
    const res = await fetch(apiPath.auth.logout, { method: "POST" })
    if (res.ok) setUser(null)
  }

  const isSuperAdmin = user?.id_role === ROLE.SUPER_ADMIN
  const isAdmin = user?.id_role === ROLE.ADMIN || isSuperAdmin

  const protectedPageFallback = checkingSession ? (
    <main>
      <p>Chargement…</p>
    </main>
  ) : (
    <Navigate to="/" replace />
  )

  return (
    <>
      <header className="site-header">
        <Link to="/" className="site-name">
          Annuaire des compétences
        </Link>

        <nav className="site-nav">
          <NavLink to="/" end>
            Accueil
          </NavLink>
          <NavLink to="/annuaire">Annuaire</NavLink>
          {user && <NavLink to="/mes-competences">Modifier</NavLink>}
          {isAdmin && <NavLink to="/admin">Administration</NavLink>}
        </nav>

        <div className="site-user">
          {user ? (
            <>
              <span>{user.nickname}</span>
              <button className="button-quiet" onClick={logout}>
                Se déconnecter
              </button>
            </>
          ) : (
            !checkingSession && (
              <a href={apiPath.auth.login}>Se connecter avec Discord</a>
            )
          )}
        </div>
      </header>

      <Routes>
        <Route
          path="/"
          element={
            <main>
              <h1>Annuaire des compétences</h1>
              <p>
                Retrouvez les étudiants de votre promotion par technologie et
                niveau de maîtrise. Connectez-vous avec Discord pour ajouter ou
                modifier vos propres compétences.
              </p>
              <Link to="/annuaire" className="button">
                Consulter l’annuaire
              </Link>
            </main>
          }
        />

        <Route path="/annuaire" element={<AnnuairePage />} />
        <Route
          path="/etudiants/:id"
          element={<FicheEtudiantPage isAdmin={isAdmin} />}
        />
        <Route
          path="/etudiants/:id/modifier"
          element={isAdmin ? <ModifierEtudiantPage /> : protectedPageFallback}
        />

        <Route
          path="/mes-competences"
          element={
            user ? (
              <MesCompetencesPage userId={user.id} />
            ) : (
              protectedPageFallback
            )
          }
        />
        <Route
          path="/admin"
          element={
            isAdmin ? (
              <AdminPage isSuperAdmin={isSuperAdmin} />
            ) : (
              protectedPageFallback
            )
          }
        />

        <Route
          path="*"
          element={
            <main>
              <p>Page introuvable.</p>
            </main>
          }
        />
      </Routes>
    </>
  )
}
