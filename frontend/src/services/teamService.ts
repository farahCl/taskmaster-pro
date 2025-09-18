import api from './api';

export interface Team {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  members: Array<{
    id: string;
    role: string;
    joinedAt: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
  _count: {
    tasks: number;
    members: number;
  };
}

export interface CreateTeamData {
  name: string;
  description?: string;
}

export interface AddMemberData {
  email: string;
  role: 'LEADER' | 'MEMBER';
}

class TeamService {
  async createTeam(data: CreateTeamData): Promise<Team> {
    const response = await api.post('/teams', data);
    return response.data.data;
  }

  async getTeams(): Promise<Team[]> {
    const response = await api.get('/teams');
    return response.data.data;
  }

  async addMember(teamId: string, data: AddMemberData): Promise<void> {
    await api.post(`/teams/${teamId}/members`, data);
  }
}

const teamService = new TeamService();
export default teamService;