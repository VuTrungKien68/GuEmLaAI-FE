import { USER_ROLE } from '@/@core/constants/global.const'

interface IBaseMenu {
  routerLink?: string
  label: string
  icon?: string
  role?: string
  className?: string
  value?: string
  isActive?: boolean
}

export interface IChildMenu extends IBaseMenu { }

export interface IMenu extends IBaseMenu {
  children?: IChildMenu[]
  section?: string
}

const Admin: IMenu[] = [
  {
    label: 'Dashboard',
    icon: 'tabler-layout-dashboard',
    routerLink: 'admin'
  },
  {
    label: 'User Management',
    icon: 'tabler-users',
    routerLink: 'admin/user-management'
  },
  {
    label: 'Import Items',
    icon: 'tabler-upload',
    routerLink: 'admin/import-items'
  },
  {
    label: 'Credits Price',
    icon: 'tabler-currency-dollar',
    routerLink: 'admin/credits-price'
  }
]

const User: IMenu[] = [
  {
    label: 'Home',
    icon: 'tabler-play',
    routerLink: 'home'
  },
  {
    label: 'Workshop',
    icon: 'tabler-file-text',
    children: [
      {
        label: 'Try-On',
        routerLink: 'try-on'
      },
      {
        label: 'Outfit Suggest',
        routerLink: 'outfit-suggest'
      }
    ]
  },
  {
    label: 'Wardrobe',
    icon: 'tabler-shirt',
    routerLink: 'wardrobe'
  },
  {
    label: 'Calendar',
    icon: 'tabler-calendar',
    routerLink: 'calendar'
  },
  {
    label: 'Referral',
    icon: 'tabler-gift',
    routerLink: 'referral'
  },
  {
    label: 'Credits',
    icon: 'tabler-credit-card',
    routerLink: 'credits'
  },
  {
    label: 'FAQ',
    icon: 'tabler-question-circle',
    routerLink: 'faq'
  }
]

export const MappingMenuByRoles = {
  [USER_ROLE.ADMIN]: Admin,
  [USER_ROLE.USER]: User
}
