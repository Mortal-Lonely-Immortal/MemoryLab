#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build installer/WixUI_zh-cn.wxl from WiX 3.14's full en-US UI strings.

Only the visible setup-flow strings are translated; any untranslated edge-case
string remains English (all IDs are kept, so the wizard never has missing text).
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "WixUI_en-us-full.wxl"
OUT = ROOT / "WixUI_zh-cn.wxl"

T = {
    # common buttons
    "WixUIBack": "上一步(&B)",
    "WixUINext": "下一步(&N)",
    "WixUICancel": "取消",
    "WixUIFinish": "完成(&F)",
    "WixUIRetry": "重试(&R)",
    "WixUIIgnore": "忽略(&I)",
    "WixUIYes": "是(&Y)",
    "WixUINo": "否(&N)",
    "WixUIOK": "确定",
    "WixUIPrint": "打印(&P)",
    # product setup titles
    "WelcomeDlg_Title": "[ProductName] 安装",
    "WelcomeDlgTitle": "{\\WixUI_Font_Bigger}欢迎使用 [ProductName] 安装向导",
    "WelcomeDlgDescription": "安装向导将把 [ProductName] 安装到您的电脑。点击“下一步”继续，或点击“取消”退出。",
    "WelcomeUpdateDlgDescriptionUpdate": "安装向导将更新您电脑上的 [ProductName]。点击“下一步”继续，或点击“取消”退出。",
    # license
    "LicenseAgreementDlg_Title": "[ProductName] 安装",
    "LicenseAgreementDlgTitle": "{\\WixUI_Font_Title}最终用户许可协议",
    "LicenseAgreementDlgDescription": "请仔细阅读以下许可协议。",
    "LicenseAgreementDlgLicenseAcceptedCheckBox": "我接受许可协议中的条款(&A)",
    "LicenseAgreementDlgBannerBitmap": "WixUI_Bmp_Banner",
    # install dir
    "InstallDirDlg_Title": "[ProductName] 安装",
    "InstallDirDlgTitle": "{\\WixUI_Font_Title}目标文件夹",
    "InstallDirDlgDescription": "点击“下一步”安装到默认文件夹，或点击“更改”选择其他位置。",
    "InstallDirDlgFolderLabel": "将 [ProductName] 安装到：",
    "InstallDirDlgChange": "更改(&C)...",
    # ready
    "VerifyReadyDlg_Title": "[ProductName] 安装",
    "VerifyReadyDlgInstallTitle": "{\\WixUI_Font_Title}准备安装 [ProductName]",
    "VerifyReadyDlgInstallText": "点击“安装”开始安装；点击“上一步”检查或修改设置；点击“取消”退出向导。",
    "VerifyReadyDlgInstall": "安装(&I)",
    "VerifyReadyDlgChangeTitle": "{\\WixUI_Font_Title}准备更改 [ProductName]",
    "VerifyReadyDlgChangeText": "点击“更改”开始；点击“上一步”检查或修改设置；点击“取消”退出向导。",
    "VerifyReadyDlgChange": "更改(&C)",
    "VerifyReadyDlgRepairTitle": "{\\WixUI_Font_Title}准备修复 [ProductName]",
    "VerifyReadyDlgRepairText": "点击“修复”修复 [ProductName] 的安装；点击“上一步”检查或修改设置；点击“取消”退出向导。",
    "VerifyReadyDlgRepair": "修复(&P)",
    "VerifyReadyDlgRemoveTitle": "{\\WixUI_Font_Title}准备卸载 [ProductName]",
    "VerifyReadyDlgRemoveText": "点击“卸载”从电脑中移除 [ProductName]；点击“上一步”检查或修改设置；点击“取消”退出向导。",
    "VerifyReadyDlgRemove": "卸载(&R)",
    "VerifyReadyDlgUpdateTitle": "{\\WixUI_Font_Title}准备更新 [ProductName]",
    "VerifyReadyDlgUpdateText": "点击“更新”更新 [ProductName]；点击“上一步”检查或修改设置；点击“取消”退出向导。",
    "VerifyReadyDlgUpdate": "更新(&U)",
    # progress
    "ProgressDlg_Title": "[ProductName] 安装",
    "ProgressDlgTitleInstalling": "{\\WixUI_Font_Title}正在安装 [ProductName]",
    "ProgressDlgTextInstalling": "请稍候，安装向导正在安装 [ProductName]。",
    "ProgressDlgTitleChanging": "{\\WixUI_Font_Title}正在更改 [ProductName]",
    "ProgressDlgTextChanging": "请稍候，安装向导正在更改 [ProductName]。",
    "ProgressDlgTitleRepairing": "{\\WixUI_Font_Title}正在修复 [ProductName]",
    "ProgressDlgTextRepairing": "请稍候，安装向导正在修复 [ProductName]。",
    "ProgressDlgTitleRemoving": "{\\WixUI_Font_Title}正在卸载 [ProductName]",
    "ProgressDlgTextRemoving": "请稍候，安装向导正在移除 [ProductName]。",
    "ProgressDlgTitleUpdating": "{\\WixUI_Font_Title}正在更新 [ProductName]",
    "ProgressDlgTextUpdating": "请稍候，安装向导正在更新 [ProductName]。",
    "ProgressDlgStatusLabel": "状态：",
    "ProgressDlgProgressBar": "安装进度",
    # finish / cancel / errors
    "ExitDialog_Title": "[ProductName] 安装",
    "ExitDialogTitle": "{\\WixUI_Font_Bigger}已完成 [ProductName] 安装向导",
    "ExitDialogDescription": "点击“完成”退出安装向导。",
    "CancelDlg_Title": "[ProductName] 安装",
    "CancelDlgText": "确定要取消 [ProductName] 安装吗？",
    "CancelDlgIconTooltip": "信息图标",
    "PrepareDlg_Title": "[ProductName] 安装",
    "PrepareDlgTitle": "{\\WixUI_Font_Bigger}欢迎使用 [ProductName] 安装向导",
    "PrepareDlgDescription": "请稍候，安装向导正在准备。",
    "UserExit_Title": "[ProductName] 安装",
    "UserExitTitle": "{\\WixUI_Font_Bigger}[ProductName] 安装向导已中断",
    "UserExitDescription1": "[ProductName] 安装已中断。系统尚未被修改。要安装此程序，请稍后重新运行安装向导。",
    "UserExitDescription2": "点击“完成”退出安装向导。",
    "FatalError_Title": "[ProductName] 安装",
    "FatalErrorTitle": "{\\WixUI_Font_Bigger}[ProductName] 安装向导提前结束",
    "FatalErrorDescription1": "由于发生错误，[ProductName] 安装向导提前结束。系统尚未被修改。要安装此程序，请稍后重新运行安装向导。",
    "FatalErrorDescription2": "点击“完成”退出安装向导。",
    "FilesInUse_Title": "[ProductName] 安装",
    "FilesInUseTitle": "{\\WixUI_Font_Title}文件正在使用",
    "FilesInUseDescription": "某些需要更新的文件当前正在使用。",
    "FilesInUseText": "以下应用程序正在使用需要更新的文件。请关闭这些程序，然后点击“重试”继续，或点击“退出”结束安装。",
    "FilesInUseExit": "退出(&X)",
    "MsiRMFilesInUse_Title": "[ProductName] 安装",
    "MsiRMFilesInUseTitle": "{\\WixUI_Font_Title}文件正在使用",
    "MsiRMFilesInUseDescription": "某些需要更新的文件当前正在使用。",
    "MsiRMFilesInUseText": "以下应用程序正在使用需要更新的文件。可让安装向导关闭它们并尝试重启，或稍后重启电脑。",
    "MsiRMFilesInUseUseRM": "关闭这些应用程序并尝试重启(&C)。",
    "MsiRMFilesInUseDontUseRM": "不要关闭这些应用程序；稍后需要重启电脑(&D)。",
    # browse / invalid directory
    "BrowseDlg_Title": "[ProductName] 安装",
    "BrowseDlgComboLabel": "浏览位置(&L)：",
    "BrowseDlgPathLabel": "文件夹名(&F)：",
    "BrowseDlgDescription": "浏览到目标文件夹",
    "BrowseDlgTitle": "{\\WixUI_Font_Title}更改目标文件夹",
    "BrowseDlgWixUI_Bmp_UpTooltip": "上一级",
    "BrowseDlgNewFolderTooltip": "新建文件夹",
    "InvalidDirDlg_Title": "[ProductName] 安装",
    "InvalidDirDlgText": "安装目录必须在本地硬盘上。",
    "InvalidDirDlgIconTooltip": "信息图标",
    # maintenance
    "MaintenanceWelcomeDlg_Title": "[ProductName] 安装",
    "MaintenanceWelcomeDlgTitle": "{\\WixUI_Font_Bigger}欢迎使用 [ProductName] 安装向导",
    "MaintenanceWelcomeDlgDescription": "安装向导允许您更改 [ProductName] 的安装方式，或从电脑中移除它。点击“下一步”继续，或点击“取消”退出。",
    "MaintenanceWelcomeDlgBitmap": "WixUI_Bmp_Dialog",
    "MaintenanceTypeDlg_Title": "[ProductName] 安装",
    "MaintenanceTypeDlgTitle": "{\\WixUI_Font_Title}更改、修复或移除安装",
    "MaintenanceTypeDlgDescription": "请选择要执行的操作。",
    "MaintenanceTypeDlgChangeButton": "更改(&C)",
    "MaintenanceTypeDlgChangeButtonTooltip": "更改安装",
    "MaintenanceTypeDlgRepairButton": "修复(&P)",
    "MaintenanceTypeDlgRepairButtonTooltip": "修复安装",
    "MaintenanceTypeDlgRemoveButton": "卸载(&R)",
    "MaintenanceTypeDlgRemoveButtonTooltip": "卸载程序",
    "MaintenanceTypeDlgChangeText": "更改功能的安装方式。",
    "MaintenanceTypeDlgChangeDisabledText": "[ProductName] 没有可单独选择的功能。",
    "MaintenanceTypeDlgRemoveText": "从电脑中移除 [ProductName]。",
    "MaintenanceTypeDlgRemoveDisabledText": "[ProductName] 无法卸载。",
    "MaintenanceTypeDlgRepairText": "修复最近一次安装中的缺失或损坏文件、快捷方式和注册表项。",
    "MaintenanceTypeDlgRepairDisabledText": "[ProductName] 无法修复。",
    # disk / error
    "DiskCostDlg_Title": "[ProductName] 安装",
    "DiskCostDlgTitle": "{\\WixUI_Font_Title}磁盘空间要求",
    "DiskCostDlgDescription": "安装所选功能所需的磁盘空间。",
    "DiskCostDlgText": "高亮显示的卷没有足够空间安装所选功能。可移除部分文件、减少功能或选择其他目标磁盘。",
    "OutOfDiskDlg_Title": "[ProductName] 安装",
    "OutOfDiskDlgTitle": "{\\WixUI_Font_Title}磁盘空间不足",
    "OutOfDiskDlgDescription": "安装所需磁盘空间超过可用空间。",
    "OutOfDiskDlgText": "高亮显示的卷没有足够空间安装当前所选功能。可移除部分文件、减少功能或选择其他目标磁盘。",
    "OutOfRbDiskDlg_Title": "[ProductName] 安装",
    "OutOfRbDiskDlgTitle": "{\\WixUI_Font_Title}磁盘空间不足",
    "OutOfRbDiskDlgDescription": "安装所需磁盘空间超过可用空间。",
    "OutOfRbDiskDlgText": "高亮显示的卷没有足够空间安装当前所选功能。可移除部分文件、减少功能或选择其他目标磁盘。",
    "OutOfRbDiskDlgText2": "或者，您可以选择禁用安装程序回滚功能。禁用回滚后，安装若被中断，将无法恢复系统原始状态。如愿意承担风险，请点击“是”。",
    "ErrorDlg_Title": "[ProductName] 安装",
    "ErrorDlgErrorText": "信息文本",
    "ErrorDlgErrorIconTooltip": "信息图标",
    # advanced/feature strings (kept for completeness if dialogs are ever used)
    "AdvancedWelcomeEulaDlg_Title": "[ProductName] 安装",
    "AdvancedWelcomeEulaDlgTitle": "{\\WixUI_Font_Title}请阅读 [ProductName] 许可协议",
    "AdvancedWelcomeEulaDlgLicenseAcceptedCheckBox": "我接受许可协议中的条款(&A)",
    "AdvancedWelcomeEulaDlgInstall": "安装(&I)",
    "AdvancedWelcomeEulaDlgAdvanced": "高级(&D)",
    "AdvancedWelcomeEulaDlgDescriptionPerUser": "点击“安装”按默认选项安装；点击“高级”更改安装选项。",
    "AdvancedWelcomeEulaDlgDescriptionPerMachine": "点击“安装”按默认选项为所有用户安装；点击“高级”更改安装选项。",
    "InstallScopeDlg_Title": "[ProductName] 安装",
    "InstallScopeDlgTitle": "{\\WixUI_Font_Title}安装范围",
    "InstallScopeDlgDescription": "选择安装范围和文件夹",
    "InstallScopeDlgPerUser": "{\\WixUI_Font_Emphasized}仅为我安装（[LogonUser]）",
    "InstallScopeDlgPerUserDescription": "[ProductName] 将安装到当前用户文件夹，仅对当前用户可用，不需要管理员权限。",
    "InstallScopeDlgNoPerUserDescription": "[ProductName] 不支持按用户安装。",
    "InstallScopeDlgPerMachine": "{\\WixUI_Font_Emphasized}为这台电脑上的所有用户安装",
    "InstallScopeDlgPerMachineDescription": "[ProductName] 将安装到所有用户可用的文件夹，需要管理员权限。",
    "InstallScopeDlgFolderLabel": "安装文件夹：",
    "InstallScopeDlgChange": "更改(&C)...",
    "CustomizeDlg_Title": "[ProductName] 安装",
    "CustomizeDlgTitle": "{\\WixUI_Font_Title}自定义安装",
    "CustomizeDlgDescription": "选择功能的安装方式。",
    "CustomizeDlgText": "点击下方树中的图标，更改功能的安装方式。",
    "CustomizeDlgBrowse": "浏览(&B)...",
    "CustomizeDlgReset": "重置(&R)",
    "CustomizeDlgDiskCost": "磁盘占用(&U)",
    "CustomizeDlgLocationLabel": "位置：",
    "FeaturesDlg_Title": "[ProductName] 安装",
    "FeaturesDlgTitle": "{\\WixUI_Font_Title}产品功能",
    "FeaturesDlgDescription": "选择功能的安装方式。",
    "FeaturesDlgInstall": "安装(&I)",
    "FeaturesDlgChange": "更改(&C)",
}


def main():
    text = SRC.read_text(encoding="utf-8")
    text = re.sub(r'<WixLocalization Culture="en-US" Codepage="1252"',
                  '<WixLocalization Culture="zh-CN" Codepage="936"', text, count=1)

    def repl(m):
        sid = m.group(1)
        full = m.group(0)
        if sid not in T:
            return full
        # Keep the comment and other attributes; replace only the text node.
        val = T[sid].replace("&", "&amp;")
        return re.sub(r'>[^<]*</String>', lambda _m: '>' + val + '</String>', full, count=1)

    text = re.sub(r'<String\s+Id="([^"]+)"[^>]*>.*?</String>', repl, text, flags=re.S)
    OUT.write_text(text, encoding="utf-8")
    print("wrote", OUT, "strings translated:", len(T))


if __name__ == "__main__":
    main()
