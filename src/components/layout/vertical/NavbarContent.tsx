'use client'

// Third-party Imports
import classnames from 'classnames'
import { useRouter } from 'next/navigation'

// Component Imports
import NavToggle from './NavToggle'
import ModeDropdown from '@components/layout/shared/ModeDropdown'
import UserDropdown from '@components/layout/shared/UserDropdown'

// Util Imports
import { verticalLayoutClasses } from '@layouts/utils/layoutClasses'
import LanguageDropdown from '../shared/LanguageDropdown'
import { useAuth } from '@/@core/contexts/AuthContext'
import { Button } from '@mui/material'

const NavbarContent = () => {
  const router = useRouter()
  const { isAuthenticated } = useAuth()

  return (
    <div className={classnames(verticalLayoutClasses.navbarContent, 'flex items-center justify-between gap-4 is-full')}>
      <div className='flex items-center gap-4'>
        <NavToggle />
      </div>
      <div className='flex items-center gap-2'>
        <LanguageDropdown />
        <ModeDropdown />
        {isAuthenticated ? (
          <UserDropdown />
        ) : (
          <div className='flex gap-2'>
            <Button variant='outlined' color='primary' onClick={() => router.push('/login')}>
              Đăng nhập
            </Button>
            <Button variant='contained' color='primary' onClick={() => router.push('/register')}>
              Đăng ký
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default NavbarContent
