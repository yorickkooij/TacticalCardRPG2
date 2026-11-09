using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using GameManagement.Animators;
using Microsoft.Xna.Framework;

namespace GameManagement.GameObjects
{
    public static class AutoAnimations
    {
        public static void RotateTo(this GameObject g, float newRotation, float duration = 1f, Func<float, float> interpolator = null)
        {
            if (interpolator == null) interpolator = Easing.EaseIn(EasingType.Cubic);
            float oldRotation = g.angle;
            newRotation -= oldRotation;
            new Animator(duration, interpolator, (float f) => g.angle = oldRotation + (f * newRotation));
        }

        public static void ScaleTo(this GameObject g, float newScale, float duration = 1f, Func<float,float> interpolator = null)
        {
            if(interpolator == null) interpolator = Easing.EaseIn(EasingType.Cubic);
            float oldScale = g.scale;
            newScale -= oldScale;
            new Animator(duration, interpolator, (float f) => g.scale = oldScale + (f * newScale));
        }

        public static void MoveTo(this GameObject g, Vector2 newPosition, float duration = 1f, Func<float, float> interpolator = null)
        {
            if (interpolator == null) interpolator = Easing.EaseIn(EasingType.Cubic);
            Vector2 oldPos = g.Position;
            newPosition -= oldPos;
            new Animator(duration, interpolator, (float f) => g.Position = oldPos + (f * newPosition));
        }

        public static void ColorTo(this SpriteGameObject g, Vector4 newColor, float duration = 1f, Func<float, float> interpolator = null)
        {
            if (interpolator == null) interpolator = Easing.EaseIn(EasingType.Cubic);
            Vector4 oldColor = g.drawColor.ToVector4();
            new Animator(duration, interpolator, (float f) => g.drawColor = new Color(f * newColor + (1 - f) * oldColor));
        }
    }
}
