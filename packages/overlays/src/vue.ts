import type VCAlertDialog from './components/alert-dialog/AlertDialog.vue';
import type VCAlertDialogAction from './components/alert-dialog/AlertDialogAction.vue';
import type VCAlertDialogCancel from './components/alert-dialog/AlertDialogCancel.vue';
import type VCAlertDialogContent from './components/alert-dialog/AlertDialogContent.vue';
import type VCAlertDialogDescription from './components/alert-dialog/AlertDialogDescription.vue';
import type VCAlertDialogTitle from './components/alert-dialog/AlertDialogTitle.vue';
import type VCAlertDialogTrigger from './components/alert-dialog/AlertDialogTrigger.vue';
import type VCAlertDialogProvider from './components/alert-dialog/AlertDialogProvider.vue';
import type VCContextMenu from './components/context-menu/ContextMenu.vue';
import type VCContextMenuCheckboxItem from './components/context-menu/ContextMenuCheckboxItem.vue';
import type VCContextMenuContent from './components/context-menu/ContextMenuContent.vue';
import type VCContextMenuGroup from './components/context-menu/ContextMenuGroup.vue';
import type VCContextMenuItem from './components/context-menu/ContextMenuItem.vue';
import type VCContextMenuItemIndicator from './components/context-menu/ContextMenuItemIndicator.vue';
import type VCContextMenuLabel from './components/context-menu/ContextMenuLabel.vue';
import type VCContextMenuRadioGroup from './components/context-menu/ContextMenuRadioGroup.vue';
import type VCContextMenuRadioItem from './components/context-menu/ContextMenuRadioItem.vue';
import type VCContextMenuSeparator from './components/context-menu/ContextMenuSeparator.vue';
import type VCContextMenuSub from './components/context-menu/ContextMenuSub.vue';
import type VCContextMenuSubContent from './components/context-menu/ContextMenuSubContent.vue';
import type VCContextMenuSubTrigger from './components/context-menu/ContextMenuSubTrigger.vue';
import type VCContextMenuTrigger from './components/context-menu/ContextMenuTrigger.vue';
import type VCDrawer from './components/drawer/Drawer.vue';
import type VCDropdownMenu from './components/dropdown-menu/DropdownMenu.vue';
import type VCDropdownMenuArrow from './components/dropdown-menu/DropdownMenuArrow.vue';
import type VCDropdownMenuCheckboxItem from './components/dropdown-menu/DropdownMenuCheckboxItem.vue';
import type VCDropdownMenuContent from './components/dropdown-menu/DropdownMenuContent.vue';
import type VCDropdownMenuGroup from './components/dropdown-menu/DropdownMenuGroup.vue';
import type VCDropdownMenuItem from './components/dropdown-menu/DropdownMenuItem.vue';
import type VCDropdownMenuItemIndicator from './components/dropdown-menu/DropdownMenuItemIndicator.vue';
import type VCDropdownMenuLabel from './components/dropdown-menu/DropdownMenuLabel.vue';
import type VCDropdownMenuRadioGroup from './components/dropdown-menu/DropdownMenuRadioGroup.vue';
import type VCDropdownMenuRadioItem from './components/dropdown-menu/DropdownMenuRadioItem.vue';
import type VCDropdownMenuSeparator from './components/dropdown-menu/DropdownMenuSeparator.vue';
import type VCDropdownMenuSub from './components/dropdown-menu/DropdownMenuSub.vue';
import type VCDropdownMenuSubContent from './components/dropdown-menu/DropdownMenuSubContent.vue';
import type VCDropdownMenuSubTrigger from './components/dropdown-menu/DropdownMenuSubTrigger.vue';
import type VCDropdownMenuTrigger from './components/dropdown-menu/DropdownMenuTrigger.vue';
import type VCHoverCard from './components/hover-card/HoverCard.vue';
import type VCHoverCardArrow from './components/hover-card/HoverCardArrow.vue';
import type VCHoverCardContent from './components/hover-card/HoverCardContent.vue';
import type VCHoverCardTrigger from './components/hover-card/HoverCardTrigger.vue';
import type VCModal from './components/modal/Modal.vue';
import type VCModalClose from './components/modal/ModalClose.vue';
import type VCModalContent from './components/modal/ModalContent.vue';
import type VCModalDescription from './components/modal/ModalDescription.vue';
import type VCModalTitle from './components/modal/ModalTitle.vue';
import type VCModalTrigger from './components/modal/ModalTrigger.vue';
import type VCPopover from './components/popover/Popover.vue';
import type VCPopoverArrow from './components/popover/PopoverArrow.vue';
import type VCPopoverClose from './components/popover/PopoverClose.vue';
import type VCPopoverContent from './components/popover/PopoverContent.vue';
import type VCPopoverTrigger from './components/popover/PopoverTrigger.vue';
import type VCPresence from './components/presence/Presence.vue';
import type VCToast from './components/toast/Toast.vue';
import type VCToastAction from './components/toast/ToastAction.vue';
import type VCToastClose from './components/toast/ToastClose.vue';
import type VCToastDescription from './components/toast/ToastDescription.vue';
import type VCToastProvider from './components/toast/ToastProvider.vue';
import type VCToastTitle from './components/toast/ToastTitle.vue';
import type VCToaster from './components/toast/Toaster.vue';
import type VCTooltip from './components/tooltip/Tooltip.vue';
import type VCTooltipArrow from './components/tooltip/TooltipArrow.vue';
import type VCTooltipContent from './components/tooltip/TooltipContent.vue';
import type VCTooltipProvider from './components/tooltip/TooltipProvider.vue';
import type VCTooltipTrigger from './components/tooltip/TooltipTrigger.vue';

declare module 'vue' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public name and declaration merging.
    export interface GlobalComponents {
        VCPresence: typeof VCPresence,
        VCAlertDialog: typeof VCAlertDialog,
        VCAlertDialogTrigger: typeof VCAlertDialogTrigger,
        VCAlertDialogContent: typeof VCAlertDialogContent,
        VCAlertDialogTitle: typeof VCAlertDialogTitle,
        VCAlertDialogDescription: typeof VCAlertDialogDescription,
        VCAlertDialogCancel: typeof VCAlertDialogCancel,
        VCAlertDialogAction: typeof VCAlertDialogAction,
        VCAlertDialogProvider: typeof VCAlertDialogProvider,
        VCModal: typeof VCModal,
        VCModalTrigger: typeof VCModalTrigger,
        VCModalContent: typeof VCModalContent,
        VCModalTitle: typeof VCModalTitle,
        VCModalDescription: typeof VCModalDescription,
        VCModalClose: typeof VCModalClose,
        VCPopover: typeof VCPopover,
        VCPopoverTrigger: typeof VCPopoverTrigger,
        VCPopoverContent: typeof VCPopoverContent,
        VCPopoverArrow: typeof VCPopoverArrow,
        VCPopoverClose: typeof VCPopoverClose,
        VCTooltipProvider: typeof VCTooltipProvider,
        VCTooltip: typeof VCTooltip,
        VCTooltipTrigger: typeof VCTooltipTrigger,
        VCTooltipContent: typeof VCTooltipContent,
        VCTooltipArrow: typeof VCTooltipArrow,
        VCDropdownMenu: typeof VCDropdownMenu,
        VCDropdownMenuTrigger: typeof VCDropdownMenuTrigger,
        VCDropdownMenuContent: typeof VCDropdownMenuContent,
        VCDropdownMenuItem: typeof VCDropdownMenuItem,
        VCDropdownMenuCheckboxItem: typeof VCDropdownMenuCheckboxItem,
        VCDropdownMenuRadioGroup: typeof VCDropdownMenuRadioGroup,
        VCDropdownMenuRadioItem: typeof VCDropdownMenuRadioItem,
        VCDropdownMenuItemIndicator: typeof VCDropdownMenuItemIndicator,
        VCDropdownMenuLabel: typeof VCDropdownMenuLabel,
        VCDropdownMenuSeparator: typeof VCDropdownMenuSeparator,
        VCDropdownMenuGroup: typeof VCDropdownMenuGroup,
        VCDropdownMenuSub: typeof VCDropdownMenuSub,
        VCDropdownMenuSubTrigger: typeof VCDropdownMenuSubTrigger,
        VCDropdownMenuSubContent: typeof VCDropdownMenuSubContent,
        VCDropdownMenuArrow: typeof VCDropdownMenuArrow,
        VCHoverCard: typeof VCHoverCard,
        VCHoverCardTrigger: typeof VCHoverCardTrigger,
        VCHoverCardContent: typeof VCHoverCardContent,
        VCHoverCardArrow: typeof VCHoverCardArrow,
        VCContextMenu: typeof VCContextMenu,
        VCContextMenuTrigger: typeof VCContextMenuTrigger,
        VCContextMenuContent: typeof VCContextMenuContent,
        VCContextMenuItem: typeof VCContextMenuItem,
        VCContextMenuCheckboxItem: typeof VCContextMenuCheckboxItem,
        VCContextMenuRadioGroup: typeof VCContextMenuRadioGroup,
        VCContextMenuRadioItem: typeof VCContextMenuRadioItem,
        VCContextMenuItemIndicator: typeof VCContextMenuItemIndicator,
        VCContextMenuLabel: typeof VCContextMenuLabel,
        VCContextMenuSeparator: typeof VCContextMenuSeparator,
        VCContextMenuGroup: typeof VCContextMenuGroup,
        VCContextMenuSub: typeof VCContextMenuSub,
        VCContextMenuSubTrigger: typeof VCContextMenuSubTrigger,
        VCContextMenuSubContent: typeof VCContextMenuSubContent,
        VCDrawer: typeof VCDrawer,
        VCToastProvider: typeof VCToastProvider,
        VCToaster: typeof VCToaster,
        VCToast: typeof VCToast,
        VCToastTitle: typeof VCToastTitle,
        VCToastDescription: typeof VCToastDescription,
        VCToastAction: typeof VCToastAction,
        VCToastClose: typeof VCToastClose,
    }
}
