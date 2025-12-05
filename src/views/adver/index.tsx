import * as React from 'react'
import { useCallback, useState } from 'react'
import { Box, Card, CardContent, CardMedia, Typography, IconButton } from '@mui/material'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Chip from '@mui/material/Chip'
import { showErrorToast, showSuccessToast } from '@/services/toast.service'
import { useAuth } from '@/@core/contexts/AuthContext'

// Định nghĩa kiểu dữ liệu sản phẩm
interface Product {
  title: string
  src: string
  price: string
  options: string[]
  description: string
}

// Dữ liệu mẫu
const products: Product[] = [
  {
    title: 'Sổ ghi chép + bút',
    src: '/images/avatars/sach.jpg',
    price: '79.000đ',
    options: ['Màu xanh', 'Màu đen', 'Màu hồng', 'Ruột kẻ ngang', 'Ruột trơn'],
    description: 'Sổ tay nhỏ gọn kèm bút bi, tiện lợi cho việc ghi chú hàng ngày.'
  },
  {
    title: 'Dây kháng lực',
    src: '/images/avatars/day-khang-luc.jpg',
    price: '69.000đ',
    options: ['Nhẹ', 'Trung bình', 'Nặng', 'Dài 1.2m', 'Dài 2m'],
    description: 'Dây kháng lực hỗ trợ tập gym, yoga, pilates.'
  },
  {
    title: 'Kìm bóp tay',
    src: '/images/avatars/kim-bop-tay.jpg',
    price: '79.000đ',
    options: ['Màu đen', 'Màu xanh'],
    description: 'Kìm bóp tay giúp tăng lực tay, nhỏ gọn dễ mang theo.'
  },
  {
    title: 'Bộ hít đất + dây',
    src: '/images/avatars/hip-dat.jpg',
    price: '199.000đ',
    options: ['Chịu lực 150kg', 'Chịu lực 200kg'],
    description: 'Bộ dụng cụ hít đất đa năng, hỗ trợ tập luyện toàn thân.'
  },
  {
    title: 'Dây nhảy LCD',
    src: '/images/avatars/nhay-day.jpg',
    price: '179.000đ',
    options: ['Màu đen', 'Màu trắng', 'Màu đỏ'],
    description: 'Dây nhảy có màn hình LCD đếm số lần nhảy, tiện lợi cho việc tập luyện.'
  },
  {
    title: 'Bóng tập cổ tay',
    src: '/images/avatars/co-tay.jpg',
    price: '169.000đ',
    options: ['Màu xanh', 'Màu đen', 'Màu hồng'],
    description: 'Bóng tập cổ tay giúp tăng sức mạnh cổ tay, giảm stress.'
  }
]

interface ProductSlideProps {
  direction?: 'horizontal' | 'vertical'
  numberShowAdverse?: number
  title?: string
}

export default function ProductSlide({ direction = 'horizontal', numberShowAdverse = 5, title }: ProductSlideProps) {
  const { user } = useAuth()
  const [currentIndex, setCurrentIndex] = useState(0)
  const isHorizontal = direction === 'horizontal'

  // State cho dialog
  const [open, setOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  // State cho form
  const [form, setForm] = useState({ phone: '', address: '', note: '' })
  const [formError, setFormError] = useState({ phone: '', address: '' })

  const handlePrev = useCallback(() => {
    setCurrentIndex(prev => (prev === 0 ? products.length - numberShowAdverse : prev - 1))
  }, [numberShowAdverse])

  const handleNext = useCallback(() => {
    setCurrentIndex(prev => (prev === products.length - numberShowAdverse ? 0 : prev + 1))
  }, [numberShowAdverse])

  // Lấy đúng numberShowAdverse sản phẩm, lặp lại nếu hết mảng
  const visibleProducts = Array.from({ length: numberShowAdverse }).map((_, i) => {
    return products[(currentIndex + i) % products.length]
  })

  // Xử lý click card
  const handleCardClick = (product: Product) => {
    setSelectedProduct(product)
    setOpen(true)
  }

  // Xử lý form
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setFormError({ ...formError, [e.target.name]: '' })
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    let valid = true
    const error: any = { phone: '', address: '' }

    if (!form.phone.trim()) {
      error.phone = 'Vui lòng nhập số điện thoại'
      valid = false
    }

    if (!form.address.trim()) {
      error.address = 'Vui lòng nhập địa chỉ giao hàng'
      valid = false
    }

    setFormError(error)

    if (valid) {
      // Xử lý submit ở đây (gửi API hoặc show toast)
      const res = await fetch('/api/send-telegram-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product: selectedProduct,
          phone: form.phone,
          address: form.address,
          note: form.note,
          fullName: user?.fullName,
          email: user.email
        })
      })

      const data = await res.json()

      if (res.ok) {
        showSuccessToast('Chúng tôi sẽ liên hệ lại bạn sớm nhất có thể! 🎉')
      } else {
        showErrorToast(data.message || 'Có lỗi xảy ra, vui lòng thử lại!')
      }

      setOpen(false)
      setForm({ phone: '', address: '', note: '' })
      setSelectedProduct(null)
    }
  }

  return (
    <Card sx={{ p: 3 }} className='w-full overflow-hidden mt-4'>
      {title && (
        <Typography variant='h5' sx={{ fontWeight: 700, ml: 2 }}>
          {title}
        </Typography>
      )}
      <Box
        sx={{
          display: 'flex',
          flexDirection: isHorizontal ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          width: isHorizontal ? '100%' : 300,
          height: isHorizontal ? 300 : 370 * numberShowAdverse + 80,
          mx: 'auto',
          background: 'transparent',
          overflow: 'hidden'
        }}
      >
        {/* Nút prev */}
        <IconButton
          onClick={handlePrev}
          sx={{
            position: 'absolute',
            left: isHorizontal ? 0 : '50%',
            top: isHorizontal ? '50%' : 0,
            transform: isHorizontal ? 'translateY(-50%)' : 'translateX(-50%)',
            zIndex: 2,
            bgcolor: 'background.paper',
            boxShadow: 2
          }}
        >
          <i
            className={isHorizontal ? 'tabler-arrow-narrow-left' : 'tabler-arrow-narrow-up'}
            style={{ fontSize: 24 }}
          />
        </IconButton>
        {/* Slide sản phẩm */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: isHorizontal ? 'row' : 'column',
            gap: 3,
            mx: isHorizontal ? 6 : 0,
            my: isHorizontal ? 0 : 6,
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            width: isHorizontal ? `100%` : 160,
            height: isHorizontal ? 260 : 260 * numberShowAdverse,
            cursor: 'pointer'
          }}
        >
          {visibleProducts.map((product, idx) => (
            <Card
              key={product.title + idx}
              sx={{
                width: isHorizontal ? `${100 / numberShowAdverse - 2}%` : 160,
                height: 260,
                borderRadius: 4,
                overflow: 'hidden',
                boxShadow: 4,
                position: 'relative',
                transition: 'transform 0.3s, box-shadow 0.3s',
                '&:hover': {
                  transform: 'translateY(-6px)',
                  boxShadow: 8
                },
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: 'background.paper'
              }}
              onClick={() => handleCardClick(product)}
            >
              <CardMedia
                component='img'
                image={product.src}
                alt={product.title}
                sx={{
                  height: 173,
                  objectFit: 'fill',
                  borderTopLeftRadius: 12,
                  borderTopRightRadius: 12
                }}
              />
              <CardContent
                sx={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  justifyContent: 'center'
                }}
              >
                <Typography variant='subtitle1' sx={{ fontWeight: 600, mb: 1 }}>
                  {product.title}
                </Typography>
                <Typography variant='h6' color='primary' sx={{ fontWeight: 700 }}>
                  {product.price}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
        {/* Nút next */}
        <IconButton
          onClick={handleNext}
          sx={{
            position: 'absolute',
            right: isHorizontal ? 0 : '50%',
            bottom: isHorizontal ? '50%' : 0,
            transform: isHorizontal ? 'translateY(50%)' : 'translateX(50%)',
            zIndex: 2,
            bgcolor: 'background.paper',
            boxShadow: 2
          }}
        >
          <i
            className={isHorizontal ? 'tabler-arrow-narrow-right' : 'tabler-arrow-narrow-down'}
            style={{ fontSize: 24 }}
          />
        </IconButton>
      </Box>
      {/* Dialog chi tiết sản phẩm + form đặt hàng */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth='xs' fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
          <Box>
            <Typography variant='h5' sx={{ fontWeight: 700 }}>
              {selectedProduct?.title}
            </Typography>
            <Typography variant='subtitle1' color='primary' sx={{ fontWeight: 700, mt: 0.5 }}>
              {selectedProduct?.price}
            </Typography>
          </Box>
          <IconButton onClick={() => setOpen(false)}>
            <i className='tabler-x' style={{ color: 'inherit', fontSize: 20 }} />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: 'background.default', p: 0 }}>
          {selectedProduct && (
            <>
              <Box mb={0} sx={{ px: 3, pt: 2 }}>
                <Box
                  sx={{
                    width: '100%',
                    height: 180,
                    borderRadius: 2,
                    overflow: 'hidden',
                    mb: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#f5f5f5'
                  }}
                >
                  <img
                    src={selectedProduct.src}
                    alt={selectedProduct.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }}
                  />
                </Box>
                <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
                  {selectedProduct.description}
                </Typography>
                {selectedProduct.options && selectedProduct.options.length > 0 && (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                    {selectedProduct.options.map(opt => (
                      <Chip
                        key={opt}
                        label={opt}
                        color='primary'
                        variant='outlined'
                        sx={{ fontWeight: 500, fontSize: 14 }}
                      />
                    ))}
                  </Box>
                )}
              </Box>
              <Box sx={{ px: 3, pb: 2, mt: 2 }}>
                <form onSubmit={handleFormSubmit}>
                  <TextField
                    label='Số điện thoại'
                    name='phone'
                    value={form.phone}
                    onChange={handleFormChange}
                    error={!!formError.phone}
                    helperText={formError.phone}
                    fullWidth
                    sx={{ mb: 2 }}
                    required
                  />
                  <TextField
                    label='Địa chỉ giao hàng'
                    name='address'
                    value={form.address}
                    onChange={handleFormChange}
                    error={!!formError.address}
                    helperText={formError.address}
                    fullWidth
                    sx={{ mb: 2 }}
                    required
                  />
                  <TextField
                    label='Ghi chú (số lượng, và các options mong muốn)'
                    name='note'
                    value={form.note}
                    onChange={handleFormChange}
                    fullWidth
                    multiline
                    minRows={2}
                    sx={{ mb: 2 }}
                  />
                  <DialogActions sx={{ px: 0 }}>
                    <Button onClick={() => setOpen(false)} color='secondary'>
                      Hủy
                    </Button>
                    <Button type='submit' variant='contained' color='primary'>
                      Đặt hàng
                    </Button>
                  </DialogActions>
                </form>
              </Box>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  )
}
