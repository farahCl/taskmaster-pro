import { PrismaClient } from '@prisma/client';
import { CreateTeamRequest, UpdateTeamRequest, AddMemberRequest, TeamResponse } from '../types/team';

const prisma = new PrismaClient();

interface PrismaTeam {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  ownerId: string;
  owner: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  members: Array<{
    id: string;
    role: string;
    joinedAt: Date;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
  tasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
  }>;
}

export class TeamService {
  async createTeam(data: CreateTeamRequest, ownerId: string): Promise<TeamResponse> {
    const { name, description } = data;

    // Validate required fields
    if (!name.trim()) {
      throw new Error('Team name is required');
    }

    // Create team with owner as initial member
    const team = await prisma.team.create({
      data: {
        name: name.trim(),
        description: description?.trim(),
        ownerId,
        members: {
          create: {
            userId: ownerId,
            role: 'LEADER'
          }
        }
      },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        },
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
            priority: true
          }
        }
      }
    });

    return this.formatTeamResponse(team);
  }

  async getUserTeams(userId: string): Promise<TeamResponse[]> {
    const teams = await prisma.team.findMany({
      where: {
        AND: [
          { isActive: true },
          {
            OR: [
              { ownerId: userId },
              {
                members: {
                  some: {
                    userId: userId
                  }
                }
              }
            ]
          }
        ]
      },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        },
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
            priority: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return teams.map((team: PrismaTeam) => this.formatTeamResponse(team));
  }

  async getTeamById(teamId: string, userId: string): Promise<TeamResponse> {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        },
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
            priority: true
          }
        }
      }
    });

    if (!team) {
      throw new Error('Team not found');
    }

    // Check if user has access to this team
    const hasAccess = team.ownerId === userId ||
                    team.members.some((member: any) => member.userId === userId);

    if (!hasAccess) {
      throw new Error('Access denied to this team');
    }

    return this.formatTeamResponse(team);
  }

  async updateTeam(teamId: string, data: UpdateTeamRequest, userId: string): Promise<TeamResponse> {
    // Check if team exists and user has permission
    const existingTeam = await prisma.team.findUnique({
      where: { id: teamId },
      include: {
        members: true
      }
    });

    if (!existingTeam) {
      throw new Error('Team not found');
    }

    // Only owner or team leaders can update
    const canUpdate = existingTeam.ownerId === userId ||
                    existingTeam.members.some((member: any) =>
                      member.userId === userId && member.role === 'LEADER'
                    );

    if (!canUpdate) {
      throw new Error('Insufficient permissions to update this team');
    }

    // Update team
    const updatedTeam = await prisma.team.update({
      where: { id: teamId },
      data,
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        },
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
            priority: true
          }
        }
      }
    });

    return this.formatTeamResponse(updatedTeam);
  }

  async addMemberByEmail(teamId: string, memberData: AddMemberRequest, userId: string): Promise<void> {
    // Check if team exists and user has permission
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { members: true }
    });

    if (!team) {
      throw new Error('Team not found');
    }

    // Only owner or team leaders can add members
    const canAddMember = team.ownerId === userId ||
                        team.members.some((member: any) =>
                          member.userId === userId && member.role === 'LEADER'
                        );

    if (!canAddMember) {
      throw new Error('Insufficient permissions to add members');
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email: memberData.email.toLowerCase() }
    });

    if (!user) {
      throw new Error('User not found with this email');
    }

    // Check if user is already a member
    const existingMember = await prisma.teamMember.findUnique({
      where: {
        userId_teamId: {
          userId: user.id,
          teamId: teamId
        }
      }
    });

    if (existingMember) {
      throw new Error('User is already a member of this team');
    }

    // Add member
    await prisma.teamMember.create({
      data: {
        userId: user.id,
        teamId: teamId,
        role: memberData.role
      }
    });
  }

  async removeMember(teamId: string, memberId: string, userId: string): Promise<void> {
    // Check if team exists and user has permission
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: {
        members: true
      }
    });

    if (!team) {
      throw new Error('Team not found');
    }

    // Only owner or team leaders can remove members (except themselves)
    const canRemoveMember = team.ownerId === userId ||
                          team.members.some((member: any) =>
                            member.userId === userId && member.role === 'LEADER'
                          );

    if (!canRemoveMember && userId !== memberId) {
      throw new Error('Insufficient permissions to remove members');
    }

    // Cannot remove the team owner
    if (team.ownerId === memberId) {
      throw new Error('Cannot remove team owner');
    }

    // Remove member
    await prisma.teamMember.delete({
      where: {
        userId_teamId: {
          userId: memberId,
          teamId: teamId
        }
      }
    });
  }

  async deleteTeam(teamId: string, userId: string): Promise<void> {
    // Check if team exists and user is owner
    const team = await prisma.team.findUnique({
      where: { id: teamId }
    });

    if (!team) {
      throw new Error('Team not found');
    }

    if (team.ownerId !== userId) {
      throw new Error('Only team owner can delete the team');
    }

    // Delete team (cascade will handle members and tasks)
    await prisma.team.delete({
      where: { id: teamId }
    });
  }

  async getTeamStats(userId: string) {
    const [totalTeams, ownedTeams, memberTeams] = await Promise.all([
      prisma.team.count({
        where: {
          AND: [
            { isActive: true },
            {
              OR: [
                { ownerId: userId },
                {
                  members: {
                    some: {
                      userId: userId
                    }
                  }
                }
              ]
            }
          ]
        }
      }),
      prisma.team.count({
        where: {
          ownerId: userId,
          isActive: true
        }
      }),
      prisma.team.count({
        where: {
          members: {
            some: {
              userId: userId
            }
          },
          ownerId: {
            not: userId
          },
          isActive: true
        }
      })
    ]);

    return {
      totalTeams,
      ownedTeams,
      memberTeams
    };
  }

  private formatTeamResponse(team: any): TeamResponse {
    return {
      id: team.id,
      name: team.name,
      description: team.description || undefined,
      isActive: team.isActive,
      createdAt: team.createdAt.toISOString(),
      updatedAt: team.updatedAt.toISOString(),
      owner: team.owner,
      members: team.members.map((member: any) => ({
        id: member.id,
        role: member.role,
        joinedAt: member.joinedAt.toISOString(),
        user: member.user
      })),
      tasks: team.tasks
    };
  }
}
