using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;

namespace GameManagement
{
    /// <summary>
    /// This class is used to control the camera and calculate the corresponding view and projection matrices.
    /// </summary>
    public class ThreeDCamera
    {
        Matrix viewMatrix;
        Matrix projectionMatrix;

        Vector3 up;
        Vector3 eye;
        Vector3 dir;

        public ThreeDCamera(Vector3 camEye, Vector3 camDir, Vector3 camUp, float aspectRatio = 4.0f / 3.0f)
        {
            up = camUp;
            eye = camEye;
            dir = camDir;

            projectionMatrix = Matrix.CreatePerspectiveFieldOfView(MathHelper.PiOver4, aspectRatio, 1.0f, 300.0f);
            UpdateViewMatrix(); 
        }
        public void Reset()
        {
            eye = new Vector3(0, 50, 100);
            up = new Vector3(0, 1, 0);
            dir = Vector3.Zero - eye;
            dir.Normalize();
        }
        public void Update(GameTime gameTime)
        {
            //Vector2 mouseChange = InputHelper.Get.MPos - InputHelper.Get.PrevMPos;
            //KeyboardState state = Keyboard.GetState();
            //float speed = 20;
            //float timeStep = (float)gameTime.ElapsedGameTime.TotalSeconds;
            //if (mouseChange != Vector2.Zero)
            //{
            //    //het draaien in het horizontale vlak
            //    dir = Vector3.Transform(dir, Matrix.CreateFromAxisAngle(up, -mouseChange.X / 250));

            //    //het draaien in het verticale vlak
            //    dir = Vector3.Transform(dir, Matrix.CreateFromAxisAngle(Vector3.Cross(up, dir), mouseChange.Y/250));//er wordt om de zijwaartse as gedraaid.

            //    dir.Normalize();
            //}
            //if (state.IsKeyDown(Keys.W))//verplaatsing in de kijkrichting
            //    eye += dir * speed * timeStep;

            //if (state.IsKeyDown(Keys.S))//verplaatsing van de kijkrichting af
            //    eye -= dir * speed * timeStep;

            //if (state.IsKeyDown(Keys.A))//links
            //    eye += Vector3.Cross(up, dir) * speed * timeStep;//zijwaarts staat pal op de kruising van naar boven en naar voren.

            //if (state.IsKeyDown(Keys.D))//rechts
            //    eye -= Vector3.Cross(up, dir) * speed * timeStep;

            //if (state.IsKeyDown(Keys.Q))//recht omhoog
            //    eye += up * speed * timeStep;

            //if (state.IsKeyDown(Keys.E))//recht naar beneden
            //    eye -= up * speed * timeStep;

            UpdateViewMatrix();
        }

        public void SetEffectParameters(Effect effect)
        {
            // Set the right matrices in the effect.
            effect.Parameters["View"].SetValue(this.ViewMatrix);
            effect.Parameters["Projection"].SetValue(this.ProjectionMatrix);

            // If the shader has a global called "CameraPosition", we set it to the right Eye position of the camera.
            EffectParameter cameraPosition = effect.Parameters["CameraPosition"];
            if (cameraPosition != null)
                effect.Parameters["CameraPosition"].SetValue(new Vector4(this.Eye, 0));
        }

        private void UpdateViewMatrix()
        {
            viewMatrix = Matrix.CreateLookAt(eye, Vector3.Zero, up);
        }

        public Vector3 Eye
        {
            get { return eye; }
            set { eye = value; UpdateViewMatrix();}
        }
        public Vector3 Direction
        {
            get { return dir; }
            set { dir = value; UpdateViewMatrix(); }
        }

        public Matrix ViewMatrix
        {
            get { return viewMatrix; }
        }
        public Matrix ProjectionMatrix
        {
            get { return projectionMatrix; }
        }
        public BoundingFrustum Frustum
        {
            get { return new BoundingFrustum(viewMatrix*projectionMatrix); }
        }
    }
}
