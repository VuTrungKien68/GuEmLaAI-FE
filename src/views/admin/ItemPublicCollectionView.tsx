'use client'

import React, { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import TextField from '@mui/material/TextField'
import Pagination from '@mui/material/Pagination'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Avatar from '@mui/material/Avatar'
import { useTheme } from '@mui/material/styles'
import { useAdminAuth } from '@/@core/hooks/useAdminAuth'
import { publicCollectionService } from '@/services/public-collection.service'
import type { PublicOutfitItem } from '@/types/public-collection.type'
import { showSuccessToast, showErrorToast } from '@/services/toast.service'
import { useTranslation } from '@/@core/hooks/useTranslation'
import CreatePublicItemModal from './components/CreatePublicItemModal'

interface PublicItemWithOutfit extends PublicOutfitItem {
  outfitName?: string
}

const ItemPublicCollectionView: React.FC = () => {
  const theme = useTheme()
  const { t } = useTranslation()
  const { isAdmin, user } = useAdminAuth()
  const [items, setItems] = useState<PublicItemWithOutfit[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedItem, setSelectedItem] = useState<PublicItemWithOutfit | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [updatingItem, setUpdatingItem] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const itemsPerPage = 10

  useEffect(() => {
    if (user?.accessToken && isAdmin) {
      loadItems()
    }
  }, [user, isAdmin])

  const loadItems = async () => {
    if (!user?.accessToken) return

    setLoading(true)
    setError(null)

    try {
      const outfits = await publicCollectionService.getOutfits()
      const allItems: PublicItemWithOutfit[] = []

      // Flatten all items from all outfits
      for (const outfit of outfits) {
        const detail = await publicCollectionService.getOutfitDetail(outfit.id)
        if (detail.items) {
          detail.items.forEach(item => {
            allItems.push({
              ...item,
              outfitName: outfit.name
            })
          })
        }
      }

      setItems(allItems)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('admin.itemPublicCollection.errors.loadItems') || 'Failed to load items'
      setError(errorMessage)
      showErrorToast(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (itemId: number) => {
    const confirmed = window.confirm(t('admin.itemPublicCollection.confirmDelete') || 'Are you sure you want to delete this item?')
    if (!confirmed) return

    try {
      await publicCollectionService.deleteItem(itemId)
      showSuccessToast(t('admin.itemPublicCollection.deleteSuccess') || 'Item deleted successfully')
      await loadItems()
    } catch (err) {
      const message = err instanceof Error ? err.message : t('admin.itemPublicCollection.deleteError') || 'Failed to delete item'
      showErrorToast(message)
    }
  }

  const openEditModal = (item: PublicItemWithOutfit) => {
    setSelectedItem(item)
    setShowEditModal(true)
  }

  // Filter items based on search query
  const filteredItems = items.filter(item => {
    const searchLower = searchQuery.toLowerCase()
    const matchesSearch = 
      item.name.toLowerCase().includes(searchLower) ||
      (item.outfitName?.toLowerCase().includes(searchLower) || false) ||
      ((item.color || '').toLowerCase().includes(searchLower))
    return matchesSearch
  })

  // Pagination logic
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage)
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery])

  if (!isAdmin) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Alert severity="error">
          {t('admin.itemPublicCollection.errors.accessDenied') || 'Access denied. Admin privileges required.'}
        </Alert>
      </Box>
    )
  }

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '50vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <Box sx={{ textAlign: 'center' }}>
          <CircularProgress size={60} />
          <Typography sx={{ mt: 2, color: 'text.secondary' }}>
            {t('admin.itemPublicCollection.loading') || 'Loading items...'}
          </Typography>
        </Box>
      </Box>
    )
  }

  return (
    <Box>
      {/* Header */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.info.main} 100%)`,
          color: 'white',
          py: 4,
          px: { xs: 2, md: 4 },
          mb: 4
        }}
      >
        <Box sx={{ maxWidth: 1400, mx: 'auto' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 64,
                  height: 64,
                  bgcolor: 'rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(10px)',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <i className="tabler-box" style={{ fontSize: '32px' }} />
              </Box>
              <Box>
                <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', mb: 1 }}>
                  {t('admin.itemPublicCollection.title') || 'Public Items'}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  {t('admin.itemPublicCollection.subtitle') || 'Manage public collection items'}
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              onClick={loadItems}
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                color: 'white',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.3)'
                }
              }}
              startIcon={<i className="tabler-refresh" />}
            >
              {t('admin.itemPublicCollection.refresh') || 'Refresh'}
            </Button>
            <Button
              variant="contained"
              onClick={() => setShowCreateModal(true)}
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(10px)',
                color: 'white',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.3)'
                }
              }}
              startIcon={<i className="tabler-plus" />}
            >
              {t('admin.itemPublicCollection.createNew') || 'Create New Item'}
            </Button>
          </Box>
        </Box>
      </Box>

      {/* Content */}
      <Box sx={{ maxWidth: 1400, mx: 'auto', px: { xs: 2, md: 4 }, pb: 4 }}>
        {/* Error Message */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5 }}>
              {t('admin.itemPublicCollection.errors.title') || 'Error'}
            </Typography>
            <Typography variant="body2">{error}</Typography>
          </Alert>
        )}

        {/* Items Table */}
        <Card sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, overflow: 'hidden' }}>
          <Box sx={{ px: 3, py: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                  {t('admin.itemPublicCollection.table.title') || 'All Items'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {filteredItems.length} {t('admin.itemPublicCollection.table.totalItems') || 'total items'}
                </Typography>
              </Box>
            </Box>

            {/* Search Filter */}
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <TextField
                placeholder={t('admin.itemPublicCollection.filters.search') || 'Search by name, outfit, or color...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                variant="outlined"
                size="small"
                sx={{ minWidth: 250, flex: 1 }}
                slotProps={{
                  input: {
                    startAdornment: <i className="tabler-search" style={{ marginRight: '8px' }} />
                  }
                }}
              />
              <Button
                variant="outlined"
                onClick={() => setSearchQuery('')}
                startIcon={<i className="tabler-x" />}
              >
                {t('admin.itemPublicCollection.filters.reset') || 'Reset'}
              </Button>
            </Box>
          </Box>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>
                    {t('admin.itemPublicCollection.table.image') || 'Image'}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>
                    {t('admin.itemPublicCollection.table.name') || 'Name'}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>
                    {t('admin.itemPublicCollection.table.outfit') || 'Outfit'}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>
                    {t('admin.itemPublicCollection.table.color') || 'Color'}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>
                    {t('admin.itemPublicCollection.table.order') || 'Display Order'}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>
                    {t('admin.itemPublicCollection.table.actions') || 'Actions'}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedItems.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell>
                      <Avatar
                        src={item.imageUrl || ''}
                        alt={item.name}
                        sx={{ width: 48, height: 48, borderRadius: 1 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography fontWeight={600}>{item.name}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography color="text.secondary">{item.outfitName || '-'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Box
                        sx={{
                          width: 24,
                          height: 24,
                          borderRadius: '4px',
                          border: '1px solid',
                          borderColor: 'divider',
                          backgroundColor: item.color || '#ccc'
                        }}
                        title={item.color || ''}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{item.displayOrder || 0}</Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                          variant="outlined"
                          size="small"
                          onClick={() => openEditModal(item)}
                          startIcon={<i className="tabler-edit" />}
                        >
                          {t('admin.itemPublicCollection.table.edit') || 'Edit'}
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          color="error"
                          onClick={() => handleDelete(item.id)}
                          startIcon={<i className="tabler-trash" />}
                        >
                          {t('admin.itemPublicCollection.table.delete') || 'Delete'}
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {filteredItems.length === 0 && !loading && (
            <Box sx={{ p: 8, textAlign: 'center' }}>
              <Typography color="text.secondary">
                {searchQuery
                  ? t('admin.itemPublicCollection.table.noResults') || 'No items match your search'
                  : t('admin.itemPublicCollection.table.noItems') || 'No items found'}
              </Typography>
            </Box>
          )}

          {/* Pagination */}
          {filteredItems.length > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider', flexWrap: 'wrap', gap: 2 }}>
              <Typography variant="body2" color="text.secondary">
                {t('admin.itemPublicCollection.pagination.showing') || 'Showing'} {(currentPage - 1) * itemsPerPage + 1} -{' '}
                {Math.min(currentPage * itemsPerPage, filteredItems.length)} {t('admin.itemPublicCollection.pagination.of') || 'of'}{' '}
                {filteredItems.length} {t('admin.itemPublicCollection.pagination.items') || 'items'}
              </Typography>
              <Pagination
                count={totalPages}
                page={currentPage}
                onChange={(_, page) => setCurrentPage(page)}
                color="primary"
                size="small"
              />
            </Box>
          )}
        </Card>
      </Box>

      {/* Edit Item Modal */}
      <Dialog
        open={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          setSelectedItem(null)
        }}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3
          }
        }}
      >
        <DialogTitle>
          {t('admin.itemPublicCollection.editModal.title') || 'Edit Item'}
        </DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            {t('admin.itemPublicCollection.editModal.hint') || 'To edit items, please use the Public Collection page'}
          </Alert>
          {selectedItem && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Typography variant="subtitle2">
                {t('admin.itemPublicCollection.editModal.itemName') || 'Item Name'}: <strong>{selectedItem.name}</strong>
              </Typography>
              <Typography variant="subtitle2">
                {t('admin.itemPublicCollection.editModal.outfit') || 'Outfit'}: <strong>{selectedItem.outfitName}</strong>
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setShowEditModal(false)
              setSelectedItem(null)
            }}
          >
            {t('admin.itemPublicCollection.editModal.close') || 'Close'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Public Item Modal */}
      <CreatePublicItemModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => loadItems()}
      />
    </Box>
  )
}

export default ItemPublicCollectionView
