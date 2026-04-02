import { useState, useCallback, useEffect } from 'react'
import { getUserFromClientCookies } from '@/utils/client-cookies'

interface UserInfo {
  points?: number
  [key: string]: any
}

// 全局用户信息状态
let globalUserInfo: UserInfo = {}
const listeners = new Set<(userInfo: UserInfo) => void>()

// 订阅用户信息变化
const subscribeToUserInfo = (callback: (userInfo: UserInfo) => void) => {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

// 更新全局用户信息
const updateGlobalUserInfo = (newUserInfo: UserInfo) => {
  globalUserInfo = { ...globalUserInfo, ...newUserInfo }
  listeners.forEach((listener) => listener(globalUserInfo))
}

export const useUserInfo = () => {
  const [userInfo, setUserInfo] = useState<UserInfo>(globalUserInfo)
  const user = getUserFromClientCookies()

  // 获取用户信息
  const fetchUserInfo = useCallback(async () => {
    if (!user?.email) return

    try {
      const response = await fetch(
        `/api/user/info?email=${encodeURIComponent(user.email)}`
      )
      const result = await response.json()

      if (result.success) {
        const newUserInfo = result.data
        setUserInfo(newUserInfo)
        updateGlobalUserInfo(newUserInfo)
        return newUserInfo
      }
    } catch (error) {
      console.error('Failed to fetch user info:', error)
    }
  }, [user?.email])

  // 更新用户信息（不重新获取，直接更新本地状态）
  const updateUserInfo = useCallback(
    (updates: Partial<UserInfo>) => {
      const newUserInfo = { ...userInfo, ...updates }
      setUserInfo(newUserInfo)
      updateGlobalUserInfo(newUserInfo)
    },
    [userInfo]
  )

  // 刷新用户信息（重新从服务器获取）
  const refreshUserInfo = useCallback(async () => {
    return await fetchUserInfo()
  }, [fetchUserInfo])

  // 订阅全局用户信息变化
  useEffect(() => {
    const unsubscribe = subscribeToUserInfo(setUserInfo)
    return unsubscribe
  }, [])

  // 初始化时获取用户信息
  useEffect(() => {
    if (user?.email && Object.keys(globalUserInfo).length === 0) {
      fetchUserInfo()
    }
  }, [user?.email, fetchUserInfo])

  return {
    userInfo,
    fetchUserInfo,
    updateUserInfo,
    refreshUserInfo,
  }
}

// 导出全局更新函数，供其他组件使用
export const updateUserInfoGlobally = updateGlobalUserInfo
