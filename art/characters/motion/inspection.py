"""Shared inspection camera for the native Blender scene and the 1020 × 594 inset."""
from math import cos, sin, pi
import numpy as np


def camera(i,t,yaw):
    x,y,z,az,elev,lens=5.17,0,1.79,7,10,8.61
    if i==0 and 6.82<=t<10.48:
        q=min(1,max(0,(t-8.35)/.93))
        x,y,z,az,elev,lens=-4.32,.2,1.63,-158+35*q*q*(3-2*q),14,8.82
    if i==1:
        x,y,z,az,elev,lens=-.74,-.41,1.69,-13,17,12.35
    if i==2:
        x,y,z,az,elev,lens=-3.54,0,1.81,-18,22,10.79
    if i==3:
        x,y,z,az,elev,lens=-.25,0,1.36,-18,20,18.48
    x,y=x*cos(yaw)-y*sin(yaw),x*sin(yaw)+y*cos(yaw)
    yaw+=az*pi/180
    e=elev*pi/180
    cam=np.array([[cos(yaw),-sin(yaw)*sin(e),sin(yaw)*cos(e),x],
                  [sin(yaw),cos(yaw)*sin(e),-cos(yaw)*cos(e),y],
                  [0,cos(e),sin(e),z],[0,0,0,1.]])
    cam[:3,3]+=22*cam[:3,2]
    return cam,lens
