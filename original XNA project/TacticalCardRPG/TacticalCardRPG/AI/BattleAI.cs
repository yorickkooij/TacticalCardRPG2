using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using Microsoft.Xna.Framework;
using TacticalCardRPG.UI;
using GameManagement;

namespace TacticalCardRPG.AI
{
    class BasicBattleAI : IBattleAI
    {
        public AttackType chooseAttack(Unit aiCard, Unit enemycard)
        {
            int[] ai = new int[] { aiCard.Stealth, aiCard.Melee, aiCard.Ranged };
            int[] enemy = new int[] { enemycard.Stealth, enemycard.Melee, enemycard.Ranged };
            Vector3 chances = new Vector3(ai[0] - enemy[0] - enemy[1] + enemy[2],
                ai[1] - enemy[1] - enemy[2] + enemy[0],
                ai[2] - enemy[2] - enemy[0] + enemy[1]);

            if (ai[0] < 1) chances.X = 0;
            if (ai[1] < 1) chances.Y = 0;
            if (ai[2] < 1) chances.Z = 0;
            if (chances.X < 0) chances.X = 0;
            if (chances.Y < 0) chances.Y = 0;
            if (chances.Z < 0) chances.Z = 0;

            if (chances.Length() == 0)
            {
                chances = new Vector3(ai[0], ai[1], ai[2]);
                if (ai[0] == 0 && ai[1] == 0 && ai[2] == 0)
                    chances = Vector3.One;
            }

            chances.Normalize();
            double d = GameEnvironment.Random.NextDouble();
            if (d < chances.X) return AttackType.Stealth;
            if (d < chances.X + chances.Y) return AttackType.Melee;
            return AttackType.Ranged;
        }

        public Unit chooseCharacter(Unit[] aiCards, Unit[] enemycards)
        {
            Unit bestunit = aiCards[0];
            int beststats = UnitStats(bestunit);
            foreach (Unit u in aiCards)
            {
                if (UnitStats(u) > beststats)
                {
                    bestunit = u;
                    beststats = UnitStats(u);
                }
            }
            return bestunit;
        }
        private int UnitStats(Unit u)
        {
            if (u == null) return 0;
            return u.GetHealth() + u.Stealth + u.Melee + u.Ranged;
        }
    }
}
