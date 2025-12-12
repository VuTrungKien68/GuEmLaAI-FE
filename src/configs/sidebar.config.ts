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
  },
  {
    label: 'Public Collection',
    icon: 'tabler-sparkles',
    routerLink: 'admin/public-collection'
  },
  {
    label: 'HTTP Logging',
    icon: 'tabler-chart-line',
    routerLink: 'admin/http-logging'
  },
  {
    label: 'Global Notifications',
    icon: 'tabler-bell',
    routerLink: 'admin/global-notifications'
  }
]

const User: IMenu[] = [
  {
    label: 'Home',
    icon: 'tabler-play',
    routerLink: 'home'
  },
  {
    label: 'Try-On',
    icon: 'tabler-hanger',
    routerLink: 'try-on'
  },
  {
    label: 'Outfit Suggest',
    icon: 'tabler-sparkles',
    routerLink: 'outfit-suggest'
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
  }
  // {
  //   label: 'FAQ',
  //   icon: 'tabler-question-circle',
  //   routerLink: 'faq'
  // }
]

export const MappingMenuByRoles = {
  [USER_ROLE.ADMIN]: Admin,
  [USER_ROLE.USER]: User
}
