using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Input;
using GameManagement.GameObjects;

namespace GameManagement
{
    public class ArrowCamera : Camera
    {
        float speed;
        public ArrowCamera(Point resolution, float speed)
            : base(resolution)
        {
            this.speed = speed;
        }
        public override void Update(GameTime gameTime)
        {
            InputHelper i = InputHelper.Get;
            Vector2 move = new Vector2((i.IsKeyDown(Keys.Left) ? -1 : 0) + (i.IsKeyDown(Keys.Right) ? 1 : 0), (i.IsKeyDown(Keys.Up) ? -1 : 0) + (i.IsKeyDown(Keys.Down) ? 1 : 0));
            move *= (float)(speed * gameTime.ElapsedGameTime.TotalSeconds);
            pos += move;
        }
    }
    public class Camera
    {
        public Vector2 pos;
        public static Camera instance;
        public Point resolution;
        public GameObject target = null;
        public Point levelBounds;

        /// <summary>
        /// The Camera class contains the current view of the game.
        /// Update the Camera in the 'Playing' GameState en set the player as the target
        /// </summary>
        /// <param name="resolution"></param>
        public Camera(Point resolution)
        {
            this.resolution = resolution;
        }

        /// <summary>
        /// Get the current instance of the camera
        /// </summary>
        public static Camera Get
        {
            get
            {
                if (instance == null)
                {
                    instance = new ArrowCamera(GameEnvironment.Resolution,100);
                }
                return instance;
            }
        }

        /// <summary>
        /// Update the camera
        /// </summary>
        /// <param name="gameTime"></param>
        public virtual void Update(GameTime gameTime)
        {
            if (target != null)
            {
                Vector2 targetPos = new Vector2(target.GlobalPosition.X + 2 * target.Velocity.X - (resolution.X / 2), target.GlobalPosition.Y + 2 * target.Velocity.Y - (resolution.Y / 2));
                targetPos.X = MathHelper.Clamp(targetPos.X, 0, levelBounds.X - resolution.X);
                targetPos.Y = MathHelper.Clamp(targetPos.Y, 0, levelBounds.Y - resolution.Y);
                pos.X = MathHelper.SmoothStep(pos.X, targetPos.X, 0.15f);
                pos.Y = MathHelper.SmoothStep(pos.Y, targetPos.Y, 0.15f);
            }
            else
                pos = Vector2.Zero;
        }

        public GameObject Target
        {
            get { return target; }
            set { target = value; }
        }

        public float X
        {
            get { return pos.X; }
        }

        public float Y
        {
            get { return pos.Y; }
        }

        public static Point MousePoint()
        {
            Vector2 mpos = InputHelper.Get.MPos;
            mpos += Get.pos;
            return new Point((int)mpos.X, (int)mpos.Y);
        }
        public static Vector2 MouseVector()
        {
            Vector2 mpos = InputHelper.Get.MPos;
            mpos += Get.pos;
            return mpos;
        }


    }

}